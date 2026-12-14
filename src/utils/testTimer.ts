export function testDeadline(minutes: string | number | undefined, now: number) {
    const duration = Number(minutes) * 60_000;
    return Number.isFinite(duration) && duration > 0 ? now + duration : null;
}

export function remainingSeconds(deadline: number, now: number) {
    return Math.max(0, Math.ceil((deadline - now) / 1000));
}
