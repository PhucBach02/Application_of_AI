 // Fetch books from API
    let books = [];
    let recommendedBooks = [];
    let filteredBooks = [];
    const booksPerPage = 8; // 2 rows, 4 books per row
    let currentPage = 1;
    let currentUsername = "";

    async function fetchUserSession() {
        try {
            const response = await fetch(`https://book-filter.project.io.vn/backend/con/check_session`, {
                credentials: 'include'
            });
            const data = await response.json();

            if (data.status === 'logged_in') {
                currentUsername = data.username;
                document.getElementById("readerName").textContent = ` ${currentUsername}`;
            }
            else {
                window.location.href = "/login.html";
            }
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Thất bại',
                text: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
                confirmButtonText: 'OK'
            }).then(() => {
                window.location.href = "/login.html";
            });
        }
    }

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
                text: 'Lỗi! Vui lòng đăng nhập lại.',
                confirmButtonText: 'OK'
            }).then(() => {
                window.location.href = "/login.html";
            });
        });
    }

    async function fetchBooks() {
      try {
        const response = await fetch('https://book-filter.project.io.vn/backend/res/getbook');
        books = await response.json();
        filteredBooks = [...books];
        await fetchRecommendedBooks(currentUsername);
        renderSliders();
        renderBooks();
      } catch (error) {
        Swal.fire({
                icon: 'error',
                title: 'Thất bại',
                text: 'Lỗi tải dữ liệu sách. Vui lòng tải lại trang.',
            })
      }
    }

    async function fetchRecommendedBooks(username) {
      try {
        const response = await fetch('https://book-filter.project.io.vn/backend/res/getuserbook', {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({ username })
        });
        recommendedBooks = await response.json();
        if (typeof recommendedBooks === "string") {
                    recommendedBooks = JSON.parse(recommendedBooks);
                }

      } catch (error) {
        Swal.fire({
                icon: 'error',
                title: 'Thất bại',
                text: 'Lỗi tải dữ liệu sách. Vui lòng tải lại trang.',
            })
      }
    }

    // Render genre sliders with SwiperJS
    function renderSliders() {
      const slidersContainer = document.getElementById('genreSliders');
      const genres = [...new Set(books.flatMap(book => book.genre.split(',')))];
      slidersContainer.innerHTML = '';
      console.log(recommendedBooks)
      // Render recommended books slider
      if (recommendedBooks.length > 0) {
        const recommendedSlider = document.createElement('div');
        recommendedSlider.className = 'space-y-2';
        recommendedSlider.innerHTML = `
          <h3 class="text-base genre-title">Sách đề xuất</h3>
          <div class="slider-container">
            <div class="swiper" data-genre="recommended">
              <div class="swiper-wrapper">
                ${recommendedBooks.map(book => `
                  <div class="swiper-slide">
                    <div class="book-card" data-id="${book.id}">
                      <img src="${book.imageUrl}" alt="${book.title}">
                      <p>${book.title}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
              <div class="swiper-button-prev"></div>
              <div class="swiper-button-next"></div>
            </div>
          </div>
        `;
        slidersContainer.appendChild(recommendedSlider);

        new Swiper(`.swiper[data-genre="recommended"]`, {
          slidesPerView: 4,
          slidesPerGroup: 2,
          spaceBetween: 16, // 1rem margin
          navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev',
          },
          speed: 500,
          effect: 'slide',
        });
      }

      // Render genre sliders (only for genres with more than 5 books)
      genres.forEach(genre => {
        const genreBooks = books.filter(book => book.genre.split(',').includes(genre));
        if (genreBooks.length > 5) {
          const slider = document.createElement('div');
          slider.className = 'space-y-2';
          slider.innerHTML = `
            <h3 class="text-base genre-title">${genre}</h3>
            <div class="slider-container">
              <div class="swiper" data-genre="${genre}">
                <div class="swiper-wrapper">
                  ${genreBooks.map(book => `
                    <div class="swiper-slide">
                      <div class="book-card" data-id="${book.id}">
                        <img src="${book.imageUrl}" alt="${book.title}">
                        <p>${book.title}</p>
                      </div>
                    </div>
                  `).join('')}
                </div>
                <div class="swiper-button-prev"></div>
                <div class="swiper-button-next"></div>
              </div>
            </div>
          `;
          slidersContainer.appendChild(slider);

          new Swiper(`.swiper[data-genre="${genre}"]`, {
            slidesPerView: 4,
            slidesPerGroup: 2,
            spaceBetween: 16, // 1rem margin
            navigation: {
              nextEl: '.swiper-button-next',
              prevEl: '.swiper-button-prev',
            },
            speed: 500,
            effect: 'slide',
          });
        }
      });

      // Add click event for book cards
      document.querySelectorAll('.book-card').forEach(card => {
        card.addEventListener('click', () => showBookDetails(card.dataset.id));
      });
    }

    // Render books grid with pagination
    function renderBooks() {
      const booksGrid = document.getElementById('booksGrid');
      const pagination = document.getElementById('pagination');
      const totalPages = Math.ceil(filteredBooks.length / booksPerPage);
      const start = (currentPage - 1) * booksPerPage;
      const end = start + booksPerPage;
      const pageBooks = filteredBooks.slice(start, end);

      booksGrid.innerHTML = pageBooks.map(book => `
        <div class="book-card" data-id="${book.id}">
          <img src="${book.imageUrl}" alt="${book.title}">
          <p>${book.title}</p>
        </div>
      `).join('');

      // Render pagination
      pagination.innerHTML = '';
      for (let i = 1; i <= totalPages; i++) {
        const button = document.createElement('button');
        button.textContent = i;
        button.className = i === currentPage ? 'active' : '';
        button.addEventListener('click', () => {
          currentPage = i;
          renderBooks();
        });
        pagination.appendChild(button);
      }

      // Add click event for book cards
      document.querySelectorAll('.book-card').forEach(card => {
        card.addEventListener('click', () => showBookDetails(card.dataset.id));
      });
    }

    // Show book details in popup
    function showBookDetails(id) {
      const book = [...books, ...recommendedBooks].find(b => b.id === id);
      if (!book) return;
    selectedBookIdForDetail = id;
      document.getElementById('detailImage').src = book.imageUrl;
      document.getElementById('detailTitle').value = book.title;
      document.getElementById('detailDescription').value = book.description;
      document.getElementById('detailAuthor').value = book.author;
      document.getElementById('detailGenre').value = book.genre;
      document.getElementById('detailKeywords').value = book.tags;
      document.getElementById('detailAudience').value = book.targetAudience;
      document.getElementById('detailAge').value = book.ageRange;
      document.getElementById('detailDifficulty').value = book.difficulty;

      const popup = document.getElementById('detailPopup');
      popup.classList.remove('hidden');
      setTimeout(() => popup.classList.add('popup-enter'), 10);
    }

    // Search and filter books
    function filterBooks() {
      const searchInput = document.getElementById('searchInput').value.toLowerCase();
      const genreFilter = document.getElementById('genreFilter').value;

      filteredBooks = books.filter(book => {
        const matchesSearch = (
          book.title.toLowerCase().includes(searchInput) ||
          book.description.toLowerCase().includes(searchInput) ||
          book.author.toLowerCase().includes(searchInput) ||
          book.genre.toLowerCase().includes(searchInput) ||
          book.tags.toLowerCase().includes(searchInput)
        );
        const matchesGenre = genreFilter ? book.genre.includes(genreFilter) : true;
        return matchesSearch && matchesGenre;
      });

      currentPage = 1; // Reset to first page
      renderBooks();
    }

    // Event listeners
    document.getElementById('searchInput').addEventListener('input', filterBooks);
    document.getElementById('genreFilter').addEventListener('change', filterBooks);
    document.getElementById("logoutButton").addEventListener("click", logout);

    // Initialize
    // fetchBooks();
    async function logout() {
      try {
        const response = await fetch("https://book-filter.project.io.vn/backend/con/logout", {
          method: "POST",
          credentials: "include"
        });

        if (!response.ok) {
          throw new Error("Đăng xuất không thành công");
        }

        // Sau khi logout thành công, chuyển về trang login
        window.location.href = "login.html";
      } catch (error) {
        console.error("Lỗi khi đăng xuất:", error);
        Swal.fire({
          icon: 'error',
          title: 'Thất bại',
          text: 'Đã xảy ra lỗi khi đăng xuất. Vui lòng thử lại.',
          confirmButtonText: 'OK'
        });
      }
    }
let selectedBookIdForDetail = null; // Biến toàn cục để lưu ID sách trong chi tiết
function removeVietnameseTones(str) {
    return str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/Đ/g, "d");
}
document.getElementById('btnReadBook').addEventListener('click', async () => {
  const bookTitle = document.getElementById('detailTitle').value.trim();
  if (!bookTitle || !selectedBookIdForDetail) {
    Swal.fire({
      icon: 'warning',
      title: 'Cảnh báo',
      text: 'Không đủ thông tin để mở file PDF.',
      confirmButtonText: 'OK'
    });
    return;
  }

  // Lấy chữ cái đầu (không dấu, in thường)
  const firstChar = removeVietnameseTones(bookTitle.charAt(0).toLowerCase());

  // Tạo tên file PDF
  const pdfFileName = `${firstChar}${selectedBookIdForDetail}.pdf`;
  const pdfPath = `/pdf/${pdfFileName}`;
  const fallbackPdf = `/pdf/zero000.pdf`;

  try {
    const response = await fetch(pdfPath, { method: 'GET' });
    if (response.ok && response.headers.get('Content-Type')?.includes('application/pdf')) {
      window.open(pdfPath, '_blank');
    } else {
      window.open(fallbackPdf, '_blank');
    }
  } catch (error) {
    console.error('Lỗi khi truy cập file PDF:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể mở file PDF.',
      confirmButtonText: 'OK'
    });
  }
});
// Thêm SweetAlert2
const script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
document.body.appendChild(script);

async function init() {
  await fetchUserSession();
 // await fetchRecommendedBooks(currentUsername);
  await fetchBooks();
}
setInterval(() => {
  checkSessionOnce();
}, 310000);
init();