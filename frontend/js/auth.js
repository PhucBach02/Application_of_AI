function checkSessionOnce() {
  fetch("https://book-filter.project.io.vn/backend/con/check_session", { credentials: "include" })
    .then(res => {
      if (!res.ok) throw new Error("Lỗi server");
      return res.json();
    })
    .then(data => {
      if (data.status !== "logged_in") {
         Swal.fire({
                icon: 'error',
                title: 'Thất bại',
                text: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
                confirmButtonText: 'OK'
            }).then(() => {
                window.location.href = "/login.html";
            });
      }
    })
    .catch(err => {
       Swal.fire({
                icon: 'error',
                title: 'Thất bại',
                text: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
                confirmButtonText: 'OK'
            }).then(() => {
                window.location.href = "/login.html";
            });
    });
}

// Gọi kiểm tra ngay khi trang load
document.addEventListener("DOMContentLoaded", () => {
  checkSessionOnce(); // kiểm ngay lần đầu
});

// Sau đó kiểm tra định kỳ mỗi 30 giây
setInterval(() => {
  checkSessionOnce();
}, 310000); //5p
