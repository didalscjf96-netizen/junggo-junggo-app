/** 지역 선택 모달 → 호출한 화면으로 값을 돌려주는 작은 통로 */
type Region = { id: string; label: string } | null;
let cb: ((r: Region) => void) | null = null;
export function waitRegion(fn: (r: Region) => void) { cb = fn; }
export function deliverRegion(r: Region): boolean { if (cb) { const f = cb; cb = null; f(r); return true; } return false; }
