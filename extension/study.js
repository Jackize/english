// Trang dự phòng khi tab đang xem không nhận overlay (trang hệ thống, tab mở trước khi cài).
window.__egOverlay.open(new URLSearchParams(location.search).get("focus") || undefined);
