import UIKit
import WebKit

/// Apple Pencil çift dokunma, sıkma (Pencil Pro) ve havada tutma (hover)
/// olaylarını web tarafına (`window.InkEngineNative`) iletir.
///
/// Kullanıcının Ayarlar > Apple Pencil'deki tercihine uyulur: "Kapalı"
/// seçildiyse hiçbir şey gönderilmez; sistem kestirmesi seçildiyse işi sistem
/// yapar.
@objc public class PencilInteractionManager: NSObject, UIPencilInteractionDelegate {
    public weak var webView: WKWebView?
    private var pencilInteraction: UIPencilInteraction?
    private var hoverRecognizer: UIHoverGestureRecognizer?
    /// Havada tutma olayları saniyede ~120 kez gelir; web'e en fazla ~30 Hz iletilir.
    private var lastHoverSent: CFTimeInterval = 0
    private static let hoverInterval: CFTimeInterval = 1.0 / 30.0

    public init(webView: WKWebView) {
        self.webView = webView
        super.init()
        setupPencilInteraction()
        setupHover()
    }

    private func setupPencilInteraction() {
        let interaction = UIPencilInteraction()
        interaction.delegate = self
        self.pencilInteraction = interaction
        self.webView?.addInteraction(interaction)
    }

    private func setupHover() {
        let hover = UIHoverGestureRecognizer(target: self, action: #selector(handleHover(_:)))
        // Web'in kendi dokunma ve işaretçi olaylarını engellemesin.
        hover.cancelsTouchesInView = false
        self.hoverRecognizer = hover
        self.webView?.addGestureRecognizer(hover)
    }

    private func send(_ js: String) {
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    private func sendDoubleTap(_ action: String) {
        send("window.InkEngineNative && window.InkEngineNative.onPencilDoubleTap('\(action)');")
    }

    // MARK: - Çift dokunma

    /// Kullanıcı tercihini web'in anladığı eyleme çevirir; `nil` ise hiçbir şey yapılmaz.
    private func tapActionName(_ action: UIPencilPreferredAction) -> String? {
        switch action {
        case .ignore:
            return nil
        case .switchEraser:
            return "switchEraser"
        case .switchPrevious:
            return "switchPrevious"
        case .showColorPalette:
            return "showColorPalette"
        case .showInkAttributes:
            return "showInkAttributes"
        default:
            if #available(iOS 17.5, *) {
                if action == .showContextualPalette { return "showColorPalette" }
                // .runSystemShortcut: işi sistem yapar.
                if action == .runSystemShortcut { return nil }
            }
            return nil
        }
    }

    /// iOS 17.5 öncesi çift dokunma.
    public func pencilInteractionDidTap(_ interaction: UIPencilInteraction) {
        if #available(iOS 17.5, *) { return } // Yeni API aşağıda karşılanır.
        guard let action = tapActionName(UIPencilInteraction.preferredTapAction) else { return }
        sendDoubleTap(action)
    }

    @available(iOS 17.5, *)
    public func pencilInteraction(_ interaction: UIPencilInteraction, didReceiveTap tap: UIPencilInteraction.Tap) {
        guard let action = tapActionName(UIPencilInteraction.preferredTapAction) else { return }
        sendDoubleTap(action)
    }

    // MARK: - Sıkma (Apple Pencil Pro)

    @available(iOS 17.5, *)
    public func pencilInteraction(_ interaction: UIPencilInteraction, didReceiveSqueeze squeeze: UIPencilInteraction.Squeeze) {
        // Sıkma başlar/sürer/biter; eylem bir kez, bırakıldığında yapılır.
        guard squeeze.phase == .ended else { return }
        switch UIPencilInteraction.preferredSqueezeAction {
        case .ignore, .runSystemShortcut:
            return
        default:
            send("window.InkEngineNative && window.InkEngineNative.onPencilSqueeze();")
        }
    }

    // MARK: - Havada tutma

    @objc private func handleHover(_ recognizer: UIHoverGestureRecognizer) {
        guard let view = recognizer.view else { return }
        let now = CACurrentMediaTime()
        let ended = recognizer.state == .ended || recognizer.state == .cancelled
        if !ended && now - lastHoverSent < Self.hoverInterval { return }
        lastHoverSent = now

        let loc = recognizer.location(in: view)
        var altitude: Double = 0.0
        var azimuth: Double = 0.0
        var roll: Double = 0.0

        if #available(iOS 16.4, *) {
            altitude = Double(recognizer.altitudeAngle)
            azimuth = Double(recognizer.azimuthAngle(in: view))
        }
        if #available(iOS 17.5, *) {
            roll = Double(recognizer.rollAngle)
        }

        send("""
        window.InkEngineNative && window.InkEngineNative.onPencilHover({
            x: \(loc.x), y: \(loc.y), altitude: \(altitude), azimuth: \(azimuth), roll: \(roll), ended: \(ended)
        });
        """)
    }
}
