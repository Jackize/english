// Trang dự phòng khi tab đang xem không nhận overlay (trang hệ thống, tab mở trước khi cài).
const params = new URLSearchParams(location.search);
window.__egOverlay.open(params.get("focus") || undefined, params.get("track") || undefined);
