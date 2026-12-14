/**
 * 真實時間作息判斷：
 * - 14:00–15:00：午睡 (nap)
 * - 22:00–07:00：夜睡 (night)
 * - 其餘時間 (07:00–14:00、15:00–22:00)：清醒日常 (awake)
 */
export function getTimeState(date = new Date(), overrideMode = 'auto') {
  if (overrideMode === 'day' || overrideMode === 'awake') {
    return { period: 'awake', lighting: 'day', label: '白天' };
  }
  if (overrideMode === 'nap') {
    return { period: 'nap', lighting: 'nap', label: '午睡' };
  }
  if (overrideMode === 'night') {
    return { period: 'night', lighting: 'night', label: '夜晚' };
  }

  const hour = date.getHours();
  if (hour >= 14 && hour < 15) {
    return { period: 'nap', lighting: 'nap', label: '午睡時間 (14:00–15:00)' };
  }
  if (hour >= 22 || hour < 7) {
    return { period: 'night', lighting: 'night', label: '晚安時間 (22:00–07:00)' };
  }
  return { period: 'awake', lighting: 'day', label: '清醒日常' };
}
