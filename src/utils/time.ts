/**
 * 备忘时间显示。V1.0 用轻量相对时间（中文，无 i18n）。
 * 头脑风暴 §前端原定绝对时间兜底，这里升级为相对时间——demo「能看」UX 更好，代码量极小。
 * 纯 TS，无 RN 依赖，可被任意层复用。
 */

export function formatMemoTime(ts: number): string {
  const now = Date.now();
  const diff = now - ts;

  // 未来时间（提醒）：X分钟后 / X小时后 / X天后
  if (diff < 0) {
    const future = -diff;
    if (future < 60_000) return '即将提醒';
    if (future < 3600_000) return `${Math.floor(future / 60_000)}分钟后`;
    if (future < 86_400_000) return `${Math.floor(future / 3600_000)}小时后`;
    return `${Math.floor(future / 86_400_000)}天后`;
  }

  if (diff < 60_000) return '刚刚';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3600_000)}小时前`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)}天前`;

  const d = new Date(ts);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if (diff < 365 * 86_400_000) return `${m}月${day}日`;
  return `${d.getFullYear()}/${m}/${day}`;
}
