import UIKit
import WebKit
import PencilKit

/// Apple Pencil girişini PencilKit ile alıp web mürekkep motoruna aktaran köprü.
///
/// Tasarım: PencilKit yalnızca bir **giriş katmanıdır**. Kalem değdiği anda
/// PencilKit düşük gecikmeli önizlemeyi çizer; çizgi bitince noktaları web'e
/// gönderilir ve yerel çizim temizlenir. Çizginin kalıcı sahibi her zaman web
/// tarafıdır (geri al, silgi, kayıt, ortak çizim orada çalışır). Böylece aynı
/// çizgi iki kez görünmez ve iki ayrı geri alma geçmişi oluşmaz.
///
/// - Parmak dokunuşları katmandan geçer (kaydırma, yakınlaştırma, araç
///   çubukları web'de çalışmaya devam eder).
/// - Katman yalnızca web'in bildirdiği tuval alanını kaplar.
/// - Kalem ve fosforlu kalem dışındaki araçlarda (silgi, kement, metin…)
///   katman devre dışıdır; kalem doğrudan web'e gider.
///
/// Kurulum (WKWebView oluşturulduktan sonra):
/// ```swift
/// let bridge = PKInkEngineBridge(webView: webView)
/// bridge.install()
/// ```
@objc public class PKInkEngineBridge: NSObject, WKScriptMessageHandler, PKCanvasViewDelegate {
    public static let messageName = "inkEngine"

    /// Apple Pencil'in bildirdiği azami basınç (UITouch.maximumPossibleForce).
    private static let maxPencilForce: CGFloat = 4.1666

    public weak var webView: WKWebView?
    public let canvasView: PencilOnlyCanvasView
    private var viewport = InkViewportConfig()

    /// Web'deki geçerli araç; çizgi bu bilgilerle web'e döner.
    private var tool = "pencil"
    private var penType: String?
    private var colorHex = "#000000"
    /// Dünya birimiyle çizgi kalınlığı (web'deki `config.width`).
    private var worldWidth: Double = 2.0
    private var opacity: Double?
    /// Web katmanın kullanılmasına izin veriyor mu (açık panel vb. yokken).
    private var webEnabled = true

    /// Yerel çizimi temizlerken tetiklenen değişiklik bildirimini yok saymak için.
    private var isClearing = false
    /// Yerel çizimdeki çizgilerden kaçı web'e gönderildi (tekrar gönderilmesin).
    private var sentCount = 0
    /// Kalem şu an kağıtta mı; temizlik sürmekte olan çizgiyi kesmesin diye ertelenir.
    private var isUsingTool = false

    public init(webView: WKWebView) {
        self.webView = webView
        self.canvasView = PencilOnlyCanvasView(frame: .zero)
        super.init()
        setupCanvas()
    }

    /// Mesaj işleyicisini kaydeder ve katmanı web görünümünün üstüne ekler.
    public func install() {
        guard let webView else { return }
        // WKUserContentController işleyiciyi güçlü tutar; zayıf vekil döngüyü önler.
        webView.configuration.userContentController.add(WeakScriptMessageHandler(self), name: Self.messageName)
        webView.addSubview(canvasView)
        canvasView.frame = .zero
    }

    /// Mesaj işleyicisini kaldırır ve katmanı söker.
    public func uninstall() {
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.messageName)
        canvasView.removeFromSuperview()
    }

    private func setupCanvas() {
        canvasView.delegate = self
        canvasView.isOpaque = false
        canvasView.backgroundColor = .clear
        canvasView.drawingPolicy = .pencilOnly
        canvasView.isScrollEnabled = false
        canvasView.contentInsetAdjustmentBehavior = .never
        canvasView.tool = PKInkingTool(.pen, color: .black, width: 2.0)
        updateInteraction()
    }

    // MARK: - WKScriptMessageHandler

    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == Self.messageName,
              let dict = message.body as? [String: Any],
              let type = dict["type"] as? String else { return }

        switch type {
        case "setTool":
            handleSetTool(dict)
        case "setViewport":
            handleSetViewport(dict)
        case "setCanvasRect":
            handleSetCanvasRect(dict)
        case "setEnabled":
            webEnabled = (dict["enabled"] as? Bool) ?? true
            updateInteraction()
        case "undo", "redo", "clear":
            // Çizgilerin sahibi web'dir; yerel çizim zaten her çizgiden sonra boşalır.
            clearNativeDrawing()
        default:
            break
        }
    }

    private func number(_ value: Any?) -> Double? {
        if let d = value as? Double { return d }
        if let n = value as? NSNumber { return n.doubleValue }
        return nil
    }

    private func handleSetTool(_ dict: [String: Any]) {
        tool = dict["tool"] as? String ?? "pencil"
        penType = dict["penType"] as? String
        colorHex = dict["color"] as? String ?? "#000000"
        worldWidth = number(dict["width"]) ?? 2.0
        opacity = number(dict["opacity"])
        applyNativeTool()
        updateInteraction()
    }

    /// Önizleme kalemini web'deki araçla eşleştirir (ekrandaki kalınlık = dünya × ölçek).
    private func applyNativeTool() {
        let color = UIColor(hex: colorHex) ?? .black
        let screenWidth = CGFloat(max(0.5, worldWidth * viewport.scale))
        if tool == "highlighter" {
            let alpha = CGFloat(opacity ?? 0.3)
            canvasView.tool = PKInkingTool(.marker, color: color.withAlphaComponent(alpha), width: screenWidth * 5)
            return
        }
        let inkType: PKInkingTool.InkType
        switch penType {
        case "fountain", "brush":
            if #available(iOS 17.0, *) { inkType = .fountainPen } else { inkType = .pen }
        case "graphite":
            inkType = .pencil
        case "marker":
            inkType = .marker
        default:
            if #available(iOS 17.0, *) { inkType = .monoline } else { inkType = .pen }
        }
        canvasView.tool = PKInkingTool(inkType, color: color, width: screenWidth)
    }

    private func handleSetViewport(_ dict: [String: Any]) {
        viewport = InkViewportConfig(
            scale: number(dict["scale"]) ?? 1.0,
            tx: number(dict["tx"]) ?? 0.0,
            ty: number(dict["ty"]) ?? 0.0,
            pageWidth: number(dict["pageWidth"]),
            pageHeight: number(dict["pageHeight"])
        )
        applyNativeTool()
    }

    /// Katman, web tuvalinin ekrandaki dikdörtgenini kaplar (CSS pikseli = nokta).
    private func handleSetCanvasRect(_ dict: [String: Any]) {
        guard let x = number(dict["x"]), let y = number(dict["y"]),
              let w = number(dict["width"]), let h = number(dict["height"]),
              let webView else { return }
        // CSS koordinatları kaydırılabilir içeriğe göredir; görünür alana çevrilir.
        let offset = webView.scrollView.contentOffset
        let zoom = webView.scrollView.zoomScale
        canvasView.frame = CGRect(
            x: x * zoom - offset.x,
            y: y * zoom - offset.y,
            width: w * zoom,
            height: h * zoom
        )
    }

    private func updateInteraction() {
        let inkTool = tool == "pencil" || tool == "highlighter"
        canvasView.isUserInteractionEnabled = webEnabled && inkTool
    }

    // MARK: - PKCanvasViewDelegate

    public func canvasViewDrawingDidChange(_ canvasView: PKCanvasView) {
        guard !isClearing else { return }
        let strokes = canvasView.drawing.strokes
        guard strokes.count > sentCount else { return }
        let payloads = strokes[sentCount...].compactMap(makePayload)
        sentCount = strokes.count
        guard !payloads.isEmpty,
              let data = try? JSONEncoder().encode(payloads),
              let json = String(data: data, encoding: .utf8) else {
            clearNativeDrawing()
            return
        }
        let js = """
        (function(list){ if (!window.InkEngineNative) return; list.forEach(function(s){ window.InkEngineNative.onStrokeCompleted(s); }); })(\(json));
        """
        // Yerel önizleme, web çizgiyi çizdikten sonra silinir; arada boşluk olmasın.
        webView?.evaluateJavaScript(js) { [weak self] _, _ in
            DispatchQueue.main.async { self?.clearNativeDrawing() }
        }
    }

    public func canvasViewDidBeginUsingTool(_ canvasView: PKCanvasView) {
        isUsingTool = true
    }

    public func canvasViewDidEndUsingTool(_ canvasView: PKCanvasView) {
        isUsingTool = false
    }

    /// Yerel önizlemeyi siler. Kalem kağıttayken silmek o anki çizgiyi keserdi;
    /// o durumda bir sonraki çizgi bittiğinde silinir (gönderilenler sayılarak
    /// tekrar gönderilmez).
    private func clearNativeDrawing() {
        guard !isUsingTool, !canvasView.drawing.strokes.isEmpty else { return }
        isClearing = true
        canvasView.drawing = PKDrawing()
        sentCount = 0
        isClearing = false
    }

    private func makePayload(_ stroke: PKStroke) -> InkStrokePayload? {
        let v = viewport
        let scale = v.scale == 0 ? 1.0 : v.scale
        let transform = stroke.transform
        var points: [InkPointData] = []
        let path = stroke.path
        points.reserveCapacity(path.count)

        for i in 0..<path.count {
            let sp = path[i]
            // Noktalar çizginin kendi uzayındadır; tuval uzayına dönüştürülür.
            let loc = sp.location.applying(transform)
            let worldX = (Double(loc.x) - v.tx) / scale
            let worldY = (Double(loc.y) - v.ty) / scale
            let pressure = Double(min(1, max(0, sp.force / Self.maxPencilForce)))
            let tilt = Self.tilt(altitude: Double(sp.altitude), azimuth: Double(sp.azimuth))
            points.append(InkPointData(
                x: worldX,
                y: worldY,
                p: pressure,
                timestamp: sp.timeOffset * 1000,
                pressure: pressure,
                velocity: nil,
                tiltX: tilt.x,
                tiltY: tilt.y,
                twist: nil
            ))
        }
        guard !points.isEmpty else { return nil }

        return InkStrokePayload(
            id: "pk-\(UUID().uuidString.prefix(8))",
            tool: tool == "highlighter" ? "highlighter" : "pencil",
            color: colorHex,
            width: tool == "highlighter" ? worldWidth * 5 : worldWidth,
            opacity: tool == "highlighter" ? (opacity ?? 0.3) : nil,
            penType: tool == "highlighter" ? nil : (penType ?? "ballpoint"),
            points: points,
            inkVersion: 2
        )
    }

    /// Yükseklik/azimut açısını (radyan) Pointer Events tiltX/tiltY değerine (derece) çevirir.
    static func tilt(altitude: Double, azimuth: Double) -> (x: Double, y: Double) {
        let tanAlt = tan(altitude)
        guard tanAlt > 1e-6 else {
            return (x: cos(azimuth) >= 0 ? 90 : -90, y: sin(azimuth) >= 0 ? 90 : -90)
        }
        let toDeg = 180.0 / Double.pi
        return (
            x: (atan(cos(azimuth) / tanAlt) * toDeg).rounded(),
            y: (atan(sin(azimuth) / tanAlt) * toDeg).rounded()
        )
    }
}

/// Yalnızca Apple Pencil dokunuşlarını alan PencilKit tuvali; parmaklar alttaki
/// web görünümüne geçer.
public final class PencilOnlyCanvasView: PKCanvasView {
    public override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        guard isUserInteractionEnabled, let touches = event?.allTouches,
              touches.contains(where: { $0.type == .pencil }) else { return nil }
        return super.hitTest(point, with: event)
    }
}

/// WKUserContentController işleyicileri güçlü tutar; köprü serbest kalabilsin diye zayıf vekil.
final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: WKScriptMessageHandler?

    init(_ target: WKScriptMessageHandler) {
        self.target = target
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(userContentController, didReceive: message)
    }
}

fileprivate extension UIColor {
    convenience init?(hex: String) {
        var hexSanitized = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        hexSanitized = hexSanitized.replacingOccurrences(of: "#", with: "")
        guard hexSanitized.count == 6 else { return nil }
        var rgb: UInt64 = 0
        guard Scanner(string: hexSanitized).scanHexInt64(&rgb) else { return nil }
        let r = CGFloat((rgb & 0xFF0000) >> 16) / 255.0
        let g = CGFloat((rgb & 0x00FF00) >> 8) / 255.0
        let b = CGFloat(rgb & 0x0000FF) / 255.0
        self.init(red: r, green: g, blue: b, alpha: 1.0)
    }
}
