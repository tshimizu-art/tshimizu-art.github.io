/**
 * 残り時間（ミリ秒）をバスケットボール用のタイマー形式にフォーマットします。
 * 60秒以上の場合は "MM:SS" 形式、60秒未満の場合は "SS.mm"（秒.2桁ミリ秒）形式になります。
 */
export function formatBasketballTime(timeMs: number): string {
  if (timeMs < 0) {
    timeMs = 0;
  }

  if (timeMs >= 60000) {
    const totalSeconds = Math.floor(timeMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const minutesStr = minutes.toString().padStart(2, '0');
    const secondsStr = seconds.toString().padStart(2, '0');
    return `${minutesStr}:${secondsStr}`;
  } else {
    const totalSeconds = Math.floor(timeMs / 1000);
    const milliseconds = Math.floor((timeMs % 1000) / 10); // 2桁ミリ秒
    const secondsStr = totalSeconds.toString().padStart(2, '0');
    const msStr = milliseconds.toString().padStart(2, '0');
    return `${secondsStr}.${msStr}`;
  }
}
