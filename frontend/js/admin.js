// const API_BASE = `/backend`;

// Hàm loại bỏ dấu tiếng Việt
function removeVietnameseTones(str) {
    return str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/Đ/g, "D");
}

// JavaScript để chuyển đổi giữa Thống kê và Quản lý sách
const statsLink = document.getElementById('statsLink');
const booksLink = document.getElementById('booksLink');
const statsSection = document.getElementById('statsSection');
const booksSection = document.getElementById('booksSection');

function setActiveLink(activeLink, inactiveLink) {
  activeLink.classList.add('bg-black', 'text-white');
  activeLink.querySelector('svg').classList.add('fill-white');
  activeLink.querySelector('svg').classList.remove('fill-[#000000]');
  activeLink.querySelector('span').classList.add('text-white');
  activeLink.querySelector('span').classList.remove('text-[#000000]');

  inactiveLink.classList.remove('bg-black', 'text-white');
  inactiveLink.querySelector('svg').classList.remove('fill-white');
  inactiveLink.querySelector('svg').classList.add('fill-[#000000]');
  inactiveLink.querySelector('span').classList.remove('text-white');
  inactiveLink.querySelector('span').classList.add('text-[#000000]');
}
statsLink.addEventListener('click', (e) => {
  e.preventDefault();
  statsSection.classList.remove('hidden');
  booksSection.classList.add('hidden');
  setActiveLink(statsLink, booksLink);
  // Lấy lại dữ liệu biểu đồ khi chuyển sang Thống kê
  fetch('https://book-filter.project.io.vn/backend/res/getStatisticsCategory', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
    .then(response => response.json())
    .then(data => {
      const labels = Object.keys(data);
      const counts = Object.values(data).map(item => item.count);
      chart1.data.labels = labels;
      chart1.data.datasets[0].data = counts;
      chart1.data.datasets[0].backgroundColor = categoryColors.slice(0, labels.length);
      chart1.data.datasets[0].borderColor = categoryColors.slice(0, labels.length);
      chart1.update();
      createCustomLegend(labels, counts, categoryColors.slice(0, labels.length));
    })
    .catch(error => {
      console.error('Lỗi khi lấy dữ liệu API cho biểu đồ donut:', error);
      createCustomLegend(fallbackCategoryData.labels, fallbackCategoryData.data, categoryColors.slice(0, fallbackCategoryData.labels.length));
    });

  fetch('https://book-filter.project.io.vn/backend/res/getStatisticsUserAge', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
    .then(response => response.json())
    .then(data => {
      const ageMap = { '7-12': 0, '13-16': 1, '17-25': 2, '26-30': 3, '31-40': 4, '>40': 5 };
      const labels = Object.keys(data).sort((a, b) => ageMap[a] - ageMap[b]);
      const counts = labels.map(label => data[label].count);
      const usedColors = ageColors.slice(0, labels.length);
      chart2.data.labels = labels;
      chart2.data.datasets[0].data = counts;
      chart2.data.datasets[0].backgroundColor = usedColors;
      chart2.data.datasets[0].borderColor = usedColors;
      chart2.update();
    })
    .catch(error => console.error('Lỗi khi lấy dữ liệu API cho biểu đồ cột:', error));
});

booksLink.addEventListener('click', (e) => {
  e.preventDefault();
  statsSection.classList.add('hidden');
  booksSection.classList.remove('hidden');
  setActiveLink(booksLink, statsLink);
  // Lấy lại dữ liệu sách khi chuyển sang Quản lý sách
  fetch('https://book-filter.project.io.vn/backend/res/getbook')
    .then(response => response.json())
    .then(data => {
      books = data;
      populateTable(books);
    })
    .catch(error => console.error('Lỗi khi lấy dữ liệu sách:', error));
});

setActiveLink(statsLink, booksLink);

// Màu sắc cho biểu đồ
const categoryColors = [
  'rgb(37,99,235)', 'rgba(48,47,91,1)', 'rgb(75,192,192)', 'rgba(21,134,220,1)',
  'rgba(55,20,124,1)', 'rgb(156,191,255)', 'rgb(54,162,235)', 'rgba(0,39,117,1)', 'rgba(148,233,184,1)'
];
const ageColors = [
  'rgb(159, 159, 248)', 'rgb(0, 0, 0)', 'rgb(146, 191, 255)', 'rgb(148, 233, 184)',
  'rgb(150, 226, 214)', 'rgb(174, 199, 237)'
];

const fallbackCategoryData = { labels: ['Khoa học', 'Văn học', 'Lịch sử', 'Công nghệ'], data: [50, 30, 20, 40] };
const fallbackAgeData = { labels: ['Dưới 18', '18-25', '26-40', 'Trên 40'], data: [80, 120, 90, 50] };

function createCustomLegend(labels, data, colors) {
  const legendContainer = document.getElementById('customLegend');
  legendContainer.innerHTML = '';
  const total = data.reduce((sum, value) => sum + value, 0); // Tính tổng
  labels.forEach((label, index) => {
    const legendItem = document.createElement('div');
    legendItem.className = 'flex items-center mb-2';
    legendItem.innerHTML = `<span class="w-4 h-4 mr-2 bg-[${colors[index]}] inline-block"></span><span>${label}: ${data[index]}</span>`;
    legendContainer.appendChild(legendItem);
  });
  // Thêm dòng tổng
  const totalItem = document.createElement('div');
  totalItem.className = 'flex items-center font-bold mt-2';
  totalItem.innerHTML = `<span class="w-4 h-4 mr-2"></span><span>Tổng: ${total}</span>`;
  legendContainer.appendChild(totalItem);
}

const ctx1 = document.getElementById('chart1').getContext('2d');
const chart1 = new Chart(ctx1, {
  type: 'doughnut',
  data: { labels: fallbackCategoryData.labels, datasets: [{ label: 'Số lượng sách', data: fallbackCategoryData.data, backgroundColor: categoryColors.slice(0, fallbackCategoryData.labels.length), borderColor: categoryColors.slice(0, fallbackCategoryData.labels.length), borderWidth: 1 }] },
  options: { responsive: false, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: tooltipItem => `${tooltipItem.label}: ${tooltipItem.raw}` } } } }
});

fetch('https://book-filter.project.io.vn/backend/res/getStatisticsCategory', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
  .then(response => response.json())
  .then(data => {
    const labels = Object.keys(data);
    const counts = Object.values(data).map(item => item.count);
    chart1.data.labels = labels;
    chart1.data.datasets[0].data = counts;
    chart1.data.datasets[0].backgroundColor = categoryColors.slice(0, labels.length);
    chart1.data.datasets[0].borderColor = categoryColors.slice(0, labels.length);
    chart1.update();
    createCustomLegend(labels, counts, categoryColors.slice(0, labels.length));
  })
  .catch(error => {
    console.error('Lỗi khi lấy dữ liệu API cho biểu đồ donut:', error);
    createCustomLegend(fallbackCategoryData.labels, fallbackCategoryData.data, categoryColors.slice(0, fallbackCategoryData.labels.length));
  });
const ctx2 = document.getElementById('chart2').getContext('2d');
const chart2 = new Chart(ctx2, {
  type: 'bar',
  data: { labels: [], datasets: [{ label: 'Số lượng độc giả', data: [], backgroundColor: [], borderColor: [], borderWidth: 1 }] },
  options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
});

fetch('https://book-filter.project.io.vn/backend/res/getStatisticsUserAge', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
  .then(response => response.json())
  .then(data => {
    const ageMap = { '7-12': 0, '13-16': 1, '17-25': 2, '26-30': 3, '31-40': 4, '>40': 5 };
    const labels = Object.keys(data).sort((a, b) => ageMap[a] - ageMap[b]);
    const counts = labels.map(label => data[label].count);
    const usedColors = ageColors.slice(0, labels.length);
    chart2.data.labels = labels;
    chart2.data.datasets[0].data = counts;
    chart2.data.datasets[0].backgroundColor = usedColors;
    chart2.data.datasets[0].borderColor = usedColors;
    chart2.update();
  })
  .catch(error => console.error('Lỗi khi lấy dữ liệu API cho biểu đồ cột:', error));
// Lấy dữ liệu sách từ API và hiển thị vào bảng
const tableBody = document.getElementById('table-body');
const searchInput = document.getElementById('searchInput');
const genreFilter = document.getElementById('genreFilter');
let books = [];

fetch('https://book-filter.project.io.vn/backend/res/getbook')
  .then(response => response.json())
  .then(data => {
    books = data;
    populateTable(books);
  })
  .catch(error => console.error('Lỗi khi lấy dữ liệu sách:', error));

function populateTable(data, newBookIds = []) {
  tableBody.innerHTML = '';
  data.forEach(book => {
    const row = document.createElement('tr');
    row.className = 'border-t text-center font-semibold text-[#464E5F] text-sm';
    row.id = `book-row-${book.id}`; // Thêm ID cho hàng
    if (newBookIds.includes(book.id)) {
      row.classList.add('new-book'); // Highlight sách mới
      setTimeout(() => row.classList.remove('new-book'), 3000); // Xóa highlight sau 3 giây
    }
    const tags = book.tags.length > 20 ? book.tags.substring(0, 20) + '...' : book.tags;
    row.innerHTML = `
      <td class="p-3">${book.id}</td>
      <td class="p-3">${book.title}</td>
      <td class="p-3">${book.author}</td>
      <td class="p-3">${book.genre}</td>
      <td class="p-3">${tags}</td>
      <td class="p-3"><a href="#" class="inline-block detail-btn"><img src="../images/detail.svg" alt="Detail" class="w-5 h-5"></a></td>
      <td class="p-3"><a href="#" class="inline-block edit-btn"><img src="../images/edit.svg" alt="Edit" class="w-5 h-5"></a></td>
      <td class="p-3"><a href="#" class="inline-block delete-btn"><img src="../images/delete.svg" alt="Delete" class="w-5 h-5"></a></td>
    `;
    tableBody.appendChild(row);
  });
}

// Lọc bảng
searchInput.addEventListener('input', () => {
  const searchTerm = searchInput.value.toLowerCase();
  const selectedGenre = genreFilter.value.toLowerCase();
  filterTable(searchTerm, selectedGenre);
});

genreFilter.addEventListener('change', () => {
  const searchTerm = searchInput.value.toLowerCase();
  const selectedGenre = genreFilter.value.toLowerCase();
  filterTable(searchTerm, selectedGenre);
});

function filterTable(searchTerm, genre) {
  const rows = tableBody.getElementsByTagName('tr');
  for (let row of rows) {
    const cells = row.getElementsByTagName('td');
    const id = cells[0].textContent.toLowerCase();
    const title = cells[1].textContent.toLowerCase();
    const author = cells[2].textContent.toLowerCase();
    const genreCell = cells[3].textContent.toLowerCase();
    const keywords = cells[4].textContent.toLowerCase();
    const matchesSearch = searchTerm === '' || id.includes(searchTerm) || title.includes(searchTerm) || author.includes(searchTerm) || keywords.includes(searchTerm);
    const matchesGenre = genre === '' || genreCell.includes(genre);
    row.style.display = matchesSearch && matchesGenre ? '' : 'none';
  }
}

// Xử lý popup Chi tiết và Cập nhật
tableBody.addEventListener('click', (e) => {
  const detailBtn = e.target.closest('.detail-btn');
  const editBtn = e.target.closest('.edit-btn');
  const deleteBtn = e.target.closest('.delete-btn');
  const row = e.target.closest('tr');
  if (!row) return;

  const id = row.cells[0].textContent;
  const book = books.find(b => b.id === id);

  if (detailBtn) {
    selectedBookIdForDetail = id;
    document.getElementById('detailTitle').value = book.title;
    document.getElementById('detailDescription').value = book.description;
    document.getElementById('detailAuthor').value = book.author;
    document.getElementById('detailGenre').value = book.genre;
    document.getElementById('detailKeywords').value = book.tags;
    document.getElementById('detailAudience').value = book.targetAudience;
    document.getElementById('detailAge').value = book.ageRange;
    document.getElementById('detailDifficulty').value = book.difficulty;
    document.getElementById('detailUrl').value = book.imageUrl;
    document.getElementById('detailImage').src = book.imageUrl;
    document.getElementById('detailPopup').classList.remove('hidden');
  } else if (editBtn) {
    selectedBookId = id;
    document.getElementById('editTitle').value = book.title;
    document.getElementById('editDescription').value = book.description;
    document.getElementById('editAuthor').value = book.author;
    document.getElementById('editGenre').value = book.genre;
    document.getElementById('editKeywords').value = book.tags;
    document.getElementById('editAudience').value = book.targetAudience;
    document.getElementById('editAge').value = book.ageRange;
    document.getElementById('editDifficulty').value = book.difficulty;
    document.getElementById('editUrl').value = book.imageUrl;
    document.getElementById('editPopup').classList.remove('hidden');
  } else if (deleteBtn) {
    Swal.fire({
      icon: 'warning',
      title: 'Xác nhận xóa',
      text: 'Bạn có chắc muốn xóa sách này không?',
      showCancelButton: true,
      confirmButtonText: 'Có',
      cancelButtonText: 'Không'
    }).then((result) => {
      if (result.isConfirmed) {
        deleteBook(id);
      }
    });
  }
});

async function deleteBook(bookId) {
  try {
    const response = await fetch('https://book-filter.project.io.vn/backend/res/deletebook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ id: bookId })
    });

    const resultText = await response.text();
    if (resultText.trim() === 'true') {
      Swal.fire({
        icon: 'success',
        title: 'Thành công',
        text: 'Xóa sách thành công!',
        confirmButtonText: 'OK'
      }).then(() => {
        fetch('https://book-filter.project.io.vn/backend/res/getbook')
          .then(response => response.json())
          .then(data => {
            books = data;
            populateTable(books);
          })
          .catch(error => console.error('Lỗi khi làm mới dữ liệu sách:', error));
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Thất bại',
        text: 'Xóa sách thất bại!',
        confirmButtonText: 'OK'
      });
    }
  } catch (error) {
    console.error('Lỗi khi gọi API xóa sách:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Đã xảy ra lỗi khi xóa sách!',
      confirmButtonText: 'OK'
    });
  }
}

// Xử lý popup
const btnAddBook = document.getElementById('btnAddBook');
const btnAddFile = document.getElementById('btnAddFile');
const popupManual = document.getElementById('popupManual');
const popupFile = document.getElementById('popupFile');
const editPopup = document.getElementById('editPopup');
const detailPopup = document.getElementById('detailPopup');

btnAddBook.addEventListener('click', () => {
  popupManual.classList.remove('hidden');
});

btnAddFile.addEventListener('click', () => {
  popupManual.classList.add('hidden');
  popupFile.classList.remove('hidden');
});

// Xử lý POST request khi xác nhận thêm sách
document.getElementById('btnConfirmManual').addEventListener('click', () => {
  const title = document.getElementById('inputTitle').value.trim();
  const description = document.getElementById('inputDescription').value.trim();
  const author = document.getElementById('inputAuthor').value.trim();
  const genre = document.getElementById('inputGenre').value.trim();
  const tags = document.getElementById('inputTags').value.trim();
  const targetAudience = document.getElementById('inputTargetAudience').value.trim();
  const ageRange = document.getElementById('inputAgeRange').value.trim();
  const difficulty = document.getElementById('inputDifficulty').value.trim();
  const imageUrl = document.getElementById('inputImageUrl').value.trim();

  const data = {
    title,
    description,
    author,
    genre,
    tags,
    targetAudience,
    ageRange,
    difficulty,
    imageUrl
  };

  fetch('https://book-filter.project.io.vn/backend/res/addbook', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data)
  })
  .then(response => response.text()) // API trả về "true"
  .then(result => {
    if (result.trim() === 'true') {
      Swal.fire({
        icon: 'success',
        title: 'Thành công',
        text: 'Sách đã được thêm thành công!',
        confirmButtonText: 'OK'
      }).then(() => {
        popupManual.classList.add('hidden');
        document.querySelectorAll('#popupManual input, #popupManual textarea').forEach(input => input.value = '');
        // Lấy lại danh sách sách từ API getbook
        fetch('https://book-filter.project.io.vn/backend/res/getbook')
          .then(response => response.json())
          .then(data => {
            books = data;
            // Tìm ID lớn nhất (giả định sách mới có ID lớn nhất)
            const maxId = books.reduce((max, book) => {
              const idNum = parseInt(book.id, 10);
              return idNum > parseInt(max, 10) ? book.id : max;
            }, books[0]?.id || '');
            populateTable(books, maxId); // Highlight sách có ID lớn nhất
            // Cuộn đến hàng cuối cùng
            const lastRow = tableBody.lastElementChild;
            if (lastRow) {
              lastRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          })
          .catch(error => {
            console.error('Lỗi khi làm mới dữ liệu sách:', error);
            Swal.fire({
              icon: 'error',
              title: 'Lỗi',
              text: 'Không thể làm mới danh sách sách!',
              confirmButtonText: 'OK'
            });
          });
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Thất bại',
        text: 'Đã xảy ra lỗi khi thêm sách!',
        confirmButtonText: 'OK'
      });
    }
  })
  .catch(error => {
    console.error('Lỗi khi thêm sách:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Đã xảy ra lỗi khi thêm sách!',
      confirmButtonText: 'OK'
    });
  });
});

// Thêm SweetAlert2
const script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
document.body.appendChild(script);

// ====== Gợi ý thể loại (Thêm sách) ======
const genreInput = document.getElementById('inputGenre');
const descriptionInput = document.getElementById('inputDescription');
const suggestGenreBtn = document.getElementById('btnSuggestGenre');

suggestGenreBtn.addEventListener('click', async () => {
  const description = descriptionInput.value.trim();

  if (!description) {
    Swal.fire({
      icon: 'warning',
      title: 'Cảnh báo',
      text: 'Vui lòng nhập mô tả trước khi gợi ý thể loại.',
      confirmButtonText: 'OK'
    });
    return;
  }

  try {
    const response = await fetch('https://book-filter.project.io.vn/backend/res/suggest_genre', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    });

    const genre = await response.text();
    genreInput.value = genre;

  } catch (error) {
    console.error('Lỗi khi gọi API:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể gợi ý thể loại từ AI.',
      confirmButtonText: 'OK'
    });
  }
});

// ====== Gợi ý tags (Thêm sách) ======
const tagsInput = document.getElementById('inputTags');
const suggestTagsBtn = document.getElementById('btnSuggestTags');

suggestTagsBtn.addEventListener('click', async () => {
  const description = document.getElementById('inputDescription').value.trim();

  if (!description) {
    Swal.fire({
      icon: 'warning',
      title: 'Cảnh báo',
      text: 'Vui lòng nhập mô tả trước khi gợi ý từ khóa.',
      confirmButtonText: 'OK'
    });
    return;
  }

  try {
    const response = await fetch('https://book-filter.project.io.vn/backend/res/suggest_tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    });

    const tags = await response.text();
    tagsInput.value = tags.replace(/\.$/, '');

  } catch (error) {
    console.error('Lỗi khi gọi API:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể gợi ý từ khóa từ AI.',
      confirmButtonText: 'OK'
    });
  }
});

// ====== Gợi ý thể loại (Cập nhật sách) ======
const editGenreInput = document.getElementById('editGenre');
const editDescriptionInput = document.getElementById('editDescription');
const editSuggestGenreBtn = document.getElementById('btnSuggestEditGenre');

editSuggestGenreBtn.addEventListener('click', async () => {
  const description = editDescriptionInput.value.trim();

  if (!description) {
    Swal.fire({
      icon: 'warning',
      title: 'Cảnh báo',
      text: 'Vui lòng nhập mô tả trước khi gợi ý thể loại.',
      confirmButtonText: 'OK'
    });
    return;
  }

  try {
    const response = await fetch('https://book-filter.project.io.vn/backend/res/suggest_genre', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    });

    const genre = await response.text();
    editGenreInput.value = genre;

  } catch (error) {
    console.error('Lỗi khi gọi API:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể gợi ý thể loại từ AI.',
      confirmButtonText: 'OK'
    });
  }
});

// ====== Gợi ý tags (Cập nhật sách) ======
const editTagsInput = document.getElementById('editKeywords');
const editSuggestTagsBtn = document.getElementById('btnSuggestEditTags');

editSuggestTagsBtn.addEventListener('click', async () => {
  const description = document.getElementById('editDescription').value.trim();

  if (!description) {
    Swal.fire({
      icon: 'warning',
      title: 'Cảnh báo',
      text: 'Vui lòng nhập mô tả trước khi gợi ý từ khóa.',
      confirmButtonText: 'OK'
    });
    return;
  }

  try {
    const response = await fetch('https://book-filter.project.io.vn/backend/res/suggest_tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description })
    });

    const tags = await response.text();
    editTagsInput.value = tags.replace(/\.$/, '');

  } catch (error) {
    console.error('Lỗi khi gọi API:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể gợi ý từ khóa từ AI.',
      confirmButtonText: 'OK'
    });
  }
});

// ====== Lưu cập nhật sách ======
let selectedBookId = null; // Biến toàn cục để lưu ID sách

document.getElementById('btnSaveEdit').addEventListener('click', async (e) => {
  e.preventDefault();

  const updatedBook = {
    id: selectedBookId,
    title: document.getElementById('editTitle').value.trim(),
    description: document.getElementById('editDescription').value.trim(),
    author: document.getElementById('editAuthor').value.trim(),
    genre: document.getElementById('editGenre').value.trim(),
    tags: document.getElementById('editKeywords').value.trim(),
    targetAudience: document.getElementById('editAudience').value.trim(),
    ageRange: parseInt(document.getElementById('editAge').value.trim()),
    difficulty: document.getElementById('editDifficulty').value,
    imageUrl: document.getElementById('editUrl').value.trim()
  };

  try {
    const response = await fetch('https://book-filter.project.io.vn/backend/res/updatebook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updatedBook)
    });

    const resultText = await response.text();
    if (resultText.trim() === 'true') {
      Swal.fire({
        icon: 'success',
        title: 'Thành công',
        text: 'Cập nhật sách thành công!',
        confirmButtonText: 'OK'
      }).then(() => {
        document.getElementById('editPopup').classList.add('hidden');
        fetch('https://book-filter.project.io.vn/backend/res/getbook')
          .then(response => response.json())
          .then(data => {
            books = data;
            populateTable(books);
          })
          .catch(error => console.error('Lỗi khi làm mới dữ liệu sách:', error));
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Thất bại',
        text: 'Cập nhật sách thất bại!',
        confirmButtonText: 'OK'
      });
    }
  } catch (error) {
    console.error('Lỗi khi cập nhật sách:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Có lỗi xảy ra khi cập nhật sách.',
      confirmButtonText: 'OK'
    });
  }
});

// ====== Đọc sách trong popup chi tiết ======
let selectedBookIdForDetail = null; // Biến toàn cục để lưu ID sách trong chi tiết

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
// Hàm reset file upload
    function resetFileUpload() {
      const csvInput = document.getElementById("csvFileInput");
      const selectedFileNameElement = document.getElementById("selectedFileName");
      const progressBar = document.getElementById("progressBar");
      const fileNameElement = document.getElementById("fileName");
      const dropZoneInstructions = document.querySelector(".drop-zone-content").querySelectorAll("p, svg");

      selectedFile = null;
      selectedFileNameElement.textContent = "";
      progressBar.classList.add("hidden");
      fileNameElement.textContent = "";
      progress.style.width = "0";
      dropZoneInstructions.forEach(el => el.classList.remove("hidden-content"));
      document.getElementById("popupFile").classList.add("hidden");
      csvInput.value = ""; // Reset input file
    }
// Upload CSV
    const uploadBtn = document.getElementById("uploadCsvBtn");
    const csvInput = document.getElementById("csvFileInput");
    const progress = document.getElementById("progress");
    const progressBar = document.getElementById("progressBar");
    const fileNameElement = document.getElementById("fileName");
    const selectedFileNameElement = document.getElementById("selectedFileName");
    const dropZoneContent = document.querySelector(".drop-zone-content");
    const dropZoneInstructions = dropZoneContent.querySelectorAll("p, svg");
    const dropZone = document.querySelector(".drop-zone");

    let selectedFile = null;

    // Kích hoạt input khi nhấn vào drop zone
    dropZone.addEventListener("click", () => {
      csvInput.click();
    });

    // Xử lý kéo thả
    dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });

    dropZone.addEventListener("dragleave", (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
    });

    dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        selectedFile = files[0];
        if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
          Swal.fire({
            icon: 'warning',
            title: 'Cảnh báo',
            text: 'Hiện tại chỉ hỗ trợ định dạng .csv',
            confirmButtonText: 'OK'
          });
          selectedFile = null;
          selectedFileNameElement.textContent = "";
          dropZoneInstructions.forEach(el => el.classList.remove("hidden-content"));
        } else {
          selectedFileNameElement.textContent = `Tệp đã chọn: ${selectedFile.name}`;
          dropZoneInstructions.forEach(el => el.classList.add("hidden-content"));
        }
      }
    });

    csvInput.addEventListener("change", (e) => {
      selectedFile = e.target.files[0];
      if (selectedFile) {
        if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
          Swal.fire({
            icon: 'warning',
            title: 'Cảnh báo',
            text: 'Hiện tại chỉ hỗ trợ định dạng .csv',
            confirmButtonText: 'OK'
          });
          selectedFile = null;
          selectedFileNameElement.textContent = "";
          dropZoneInstructions.forEach(el => el.classList.remove("hidden-content"));
          csvInput.value = "";
        } else {
          selectedFileNameElement.textContent = `Tệp đã chọn: ${selectedFile.name}`;
          dropZoneInstructions.forEach(el => el.classList.add("hidden-content"));
        }
      }
    });

    uploadBtn.addEventListener("click", async () => {
  if (!selectedFile) {
    Swal.fire({
      icon: 'warning',
      title: 'Cảnh báo',
      text: 'Vui lòng chọn hoặc kéo thả một tệp CSV trước khi tải lên!',
      confirmButtonText: 'OK'
    });
    return;
  }

  const formData = new FormData();
  formData.append("file", selectedFile);

  // Hiển thị thanh tiến độ với tên file
  progressBar.classList.remove("hidden");
  fileNameElement.textContent = selectedFile.name;
  let progressWidth = 0;

  try {
    const response = await fetch("https://book-filter.project.io.vn/backend/res/upload", {
      method: "POST",
      body: formData,
    });

//    // Cập nhật thanh tiến độ (giả lập)
//    const interval = setInterval(() => {
//      if (progressWidth < 90) {
//        progressWidth += 10;
//        progress.style.width = `${progressWidth}%`;
//      }
//    }, 500);

    const result = await response.json(); // Giả định API trả về danh sách sách

//    clearInterval(interval);
//    progressWidth = 100;
//    progress.style.width = `${progressWidth}%`;

    if (Array.isArray(result) && result.length > 0) {
      // API trả về danh sách sách mới thêm
      const newBookIds = result.map(book => book.id); // Lấy danh sách ID sách mới
      Swal.fire({
        icon: 'success',
        title: 'Thành công',
        text: `Đã thêm ${newBookIds.length} sách thành công!`,
        confirmButtonText: 'OK'
      }).then(() => {
        resetFileUpload();
        // Lấy lại danh sách sách từ API getbook
        fetch('https://book-filter.project.io.vn/backend/res/getbook')
          .then(response => response.json())
          .then(data => {
            books = data;
            populateTable(books, newBookIds); // Truyền newBookIds để highlight
            // Cuộn đến sách mới đầu tiên
            if (newBookIds.length > 0) {
              const firstNewBookRow = document.getElementById(`book-row-${newBookIds[0]}`);
              if (firstNewBookRow) {
                firstNewBookRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }
          })
          .catch(error => {
            console.error('Lỗi khi làm mới dữ liệu sách:', error);
            Swal.fire({
              icon: 'error',
              title: 'Lỗi',
              text: 'Không thể làm mới danh sách sách!',
              confirmButtonText: 'OK'
            });
          });
      });
    } else if (result === "true") {
      // Hỗ trợ trường hợp API chưa cập nhật, trả về "true"
      Swal.fire({
        icon: 'success',
        title: 'Thành công',
        text: 'Thêm sách thành công!',
        confirmButtonText: 'OK'
      }).then(() => {
        resetFileUpload();
        fetch('https://book-filter.project.io.vn/backend/res/getbook')
          .then(response => response.json())
          .then(data => {
            books = data;
            populateTable(books); // Không highlight vì không biết sách mới
          })
          .catch(error => console.error('Lỗi khi làm mới dữ liệu sách:', error));
      });
    } else {
      // Xử lý lỗi từ API
      let errorMessage = 'Thêm thất bại!';
      switch (result.trim()) {
        case "false01":
          errorMessage = 'File rỗng!';
          break;
        case "false02":
          errorMessage = 'Chỉ chấp nhận định dạng .csv!';
          break;
        default:
          errorMessage = `Lỗi không xác định: ${result}`;
      }
      Swal.fire({
        icon: 'error',
        title: 'Thất bại',
        text: errorMessage,
        confirmButtonText: 'OK'
      }).then(() => {
        resetFileUpload();
      });
    }
  } catch (error) {
//    clearInterval(interval);
//    progressWidth = 100;
//    progress.style.width = `${progressWidth}%`;
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Upload thất bại (lỗi mạng)!',
      confirmButtonText: 'OK'
    }).then(() => {
      resetFileUpload();
    });
  }
});

    // Gán sự kiện mở popup từ nút "Thêm bằng tệp"
    document.getElementById("btnAddFile").addEventListener("click", () => {
      resetFileUpload();
      document.getElementById("popupFile").classList.remove("hidden");
    });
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
// Thêm các thư viện cần thiết
const scriptHtml2Canvas = document.createElement('script');
scriptHtml2Canvas.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
document.head.appendChild(scriptHtml2Canvas);

const scriptJsPDF = document.createElement('script');
scriptJsPDF.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
document.head.appendChild(scriptJsPDF);

// Hàm gọi API
async function fetchApi(url, options = {}) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!response.ok) throw new Error(`Lỗi khi gọi API: ${response.status}`);
    const data = await response.json();
    console.log(`Dữ liệu từ ${url}:`, data); // Log dữ liệu API để kiểm tra
    return data;
  } catch (error) {
    console.error(`Lỗi tại ${url}:`, error);
    throw error;
  }
}

// Hàm tạo custom legend
function createCustomLegendForPDF(labels, data, colors, container) {
  container.innerHTML = '';
  const total = data.reduce((sum, value) => sum + value, 0);
  labels.forEach((label, index) => {
    const legendItem = document.createElement('div');
    legendItem.className = 'flex items-center mb-2';
    legendItem.innerHTML = `<span class="w-4 h-4 mr-2 inline-block bg-[${colors[index]}]"></span><span>${label}: ${data[index]}</span>`;
    container.appendChild(legendItem);
  });
  const totalItem = document.createElement('div');
  totalItem.className = 'flex items-center font-bold mt-2';
  totalItem.innerHTML = `<span class="w-4 h-4 mr-2"></span><span>Tổng: ${total}</span>`;
  container.appendChild(totalItem);
}

// Hàm xuất biểu đồ và custom legend ra PDF
async function exportChartToPdf() {
  // Tạo container tạm thời cho PDF
  const pdfContainer = document.createElement('div');
  pdfContainer.style.backgroundColor = '#fff';
  pdfContainer.style.padding = '20px';
  pdfContainer.style.width = '800px'; // Phù hợp với trang A4
  pdfContainer.style.position = 'absolute';
  pdfContainer.style.left = '-9999px';

  // Thêm tiêu đề
  const title = document.createElement('h1');
  title.textContent = 'Thống Kê Sách';
  title.style.textAlign = 'center';
  title.style.fontSize = '24px';
  title.style.marginBottom = '20px';
  title.style.fontWeight = 'bold';
  pdfContainer.appendChild(title);

  // Thêm ngày giờ
  const date = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const dateElement = document.createElement('p');
  dateElement.textContent = `Ngày xuất: ${date}`;
  dateElement.style.textAlign = 'center';
  dateElement.style.fontSize = '14px';
  dateElement.style.marginBottom = '20px';
  pdfContainer.appendChild(dateElement);

  // Tạo container cho biểu đồ donut và legend
  const chart1Container = document.createElement('div');
  chart1Container.className = 'flex flex-row items-center justify-center gap-[10%]'
  chart1Container.style.marginBottom = '30px';

  // Tạo canvas mới cho biểu đồ donut
  const chart1Canvas = document.createElement('canvas');
  chart1Canvas.width = 400;
  chart1Canvas.height = 400;
  chart1Container.appendChild(chart1Canvas);

  // Tạo container cho custom legend
  const customLegend = document.createElement('div');
  customLegend.className = 'flex flex-col gap-1 text-sm ml-6  font-semibold';
  // customLegend.style.marginLeft = '20px';
  chart1Container.appendChild(customLegend);
  pdfContainer.appendChild(chart1Container);

  // Tạo container cho biểu đồ cột
  const chart2Container = document.createElement('div');
  chart2Container.style.display = 'flex';
  chart2Container.style.justifyContent = 'center';
  const chart2Canvas = document.createElement('canvas');
  chart2Canvas.width = 600;
  chart2Canvas.height = 400;
  chart2Container.appendChild(chart2Canvas);
  pdfContainer.appendChild(chart2Container);

  // Thêm pdfContainer vào body
  document.body.appendChild(pdfContainer);

  try {
    // Lấy dữ liệu từ API
    const categoryData = await fetchApi('https://book-filter.project.io.vn/backend/res/getStatisticsCategory');
    const userAgeData = await fetchApi('https://book-filter.project.io.vn/backend/res/getStatisticsUserAge');

    // Màu sắc cho biểu đồ
    const categoryColors = ['rgb(37,99,235)', 'rgba(48,47,91,1)', 'rgb(75,192,192)', 'rgba(21,134,220,1)', 'rgba(55,20,124,1)', 'rgb(156,191,255)', 'rgb(54,162,235)', 'rgba(0,39,117,1)', 'rgba(148,233,184,1)'];
    const ageColors = ['rgb(159,159,248)', 'rgb(0,0,0)', 'rgb(146,191,255)', 'rgb(148,233,184)', 'rgb(150,226,214)', 'rgb(174,199,237)'];

    // Dữ liệu fallback nếu API trả về lỗi
    const fallbackCategoryData = {
      labels: ['Khoa học', 'Văn học', 'Lịch sử', 'Công nghệ'],
      data: [50, 30, 20, 40]
    };
    const fallbackAgeData = {
      labels: ['Dưới 18', '18-25', '26-40', 'Trên 40'],
      data: [80, 120, 90, 50]
    };

    // Xử lý dữ liệu cho biểu đồ donut
    let chart1Data;
    if (categoryData && typeof categoryData === 'object' && Object.keys(categoryData).length > 0) {
      chart1Data = {
        labels: Object.keys(categoryData),
        data: Object.values(categoryData).map(item => item.count)
      };
    } else {
      chart1Data = fallbackCategoryData;
    }

    // Vẽ biểu đồ donut
    new Chart(chart1Canvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: chart1Data.labels,
        datasets: [{
          label: 'Số lượng sách',
          data: chart1Data.data,
          backgroundColor: categoryColors.slice(0, chart1Data.labels.length),
          borderColor: categoryColors.slice(0, chart1Data.labels.length),
          borderWidth: 1
        }]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: tooltipItem => `${tooltipItem.label}: ${tooltipItem.raw}` } }
        }
      }
    });

    // Tạo custom legend cho biểu đồ donut
    createCustomLegendForPDF(chart1Data.labels, chart1Data.data, categoryColors.slice(0, chart1Data.labels.length), customLegend);

    // Xử lý dữ liệu cho biểu đồ cột
    let chart2Data;
    const ageMap = { '7-12': 0, '13-16': 1, '17-25': 2, '26-30': 3, '31-40': 4, '>40': 5 };
    if (userAgeData && typeof userAgeData === 'object' && Object.keys(userAgeData).length > 0) {
      chart2Data = {
        labels: Object.keys(userAgeData).sort((a, b) => ageMap[a] - ageMap[b]),
        data: Object.keys(userAgeData).sort((a, b) => ageMap[a] - ageMap[b]).map(label => userAgeData[label].count)
      };
    } else {
      chart2Data = fallbackAgeData;
    }

    // Vẽ biểu đồ cột
    new Chart(chart2Canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: chart2Data.labels,
        datasets: [{
          label: 'Số lượng độc giả',
          data: chart2Data.data,
          backgroundColor: ageColors.slice(0, chart2Data.labels.length),
          borderColor: ageColors.slice(0, chart2Data.labels.length),
          borderWidth: 1
        }]
      },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } }
      }
    });

    // Chờ một chút để đảm bảo biểu đồ được vẽ xong
    setTimeout(() => {
      html2canvas(pdfContainer, { scale: 2, useCORS: true }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');

        // Tính toán kích thước để căn giữa ảnh trong PDF
        const imgWidth = 180; // Chiều rộng ảnh trong PDF (mm)
        const pageHeight = pdf.internal.pageSize.height;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        const marginTop = 20;

        // Nếu nội dung quá dài, thêm trang mới
        if (imgHeight > pageHeight - 40) {
          pdf.addImage(imgData, 'PNG', 15, marginTop, imgWidth, pageHeight - 40);
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 15, marginTop - (pageHeight - 40), imgWidth, imgHeight - (pageHeight - 40));
        } else {
          pdf.addImage(imgData, 'PNG', 15, marginTop, imgWidth, imgHeight);
        }

        pdf.save('thong_ke_sach.pdf');

        // Xóa pdfContainer sau khi xuất
        document.body.removeChild(pdfContainer);
      }).catch(error => {
        console.error('Lỗi khi xuất PDF:', error);
        Swal.fire({
          icon: 'error',
          title: 'Thất bại',
          text: 'Không thể xuất file PDF!',
          confirmButtonText: 'OK'
        });
      });
    }, 1500); // Độ trễ 1500ms để đảm bảo biểu đồ được vẽ xong
  } catch (error) {
    console.error('Lỗi khi lấy dữ liệu API:', error);
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể lấy dữ liệu từ API. Vui lòng kiểm tra kết nối hoặc thử lại!',
      confirmButtonText: 'OK'
    });
    document.body.removeChild(pdfContainer);
  }
}

// Gắn sự kiện cho nút Xuất PDF
document.addEventListener('DOMContentLoaded', () => {
  const exportButton = document.getElementById('exportButton');
  if (exportButton) {
    exportButton.addEventListener('click', exportChartToPdf);
  } else {
    console.error('Không tìm thấy nút exportButton');
  }
});
// ... (Giữ nguyên toàn bộ mã hiện có của admin.js, bao gồm biểu đồ, quản lý sách, v.v.) ...

// Hàm gọi API
async function fetchApi(url, options = {}) {
  try {
    const response = await fetch(url, {
      method: options.method || 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!response.ok) throw new Error(`Lỗi khi gọi API: ${response.status}`);
    const data = await response.json();
    console.log(`Dữ liệu từ ${url}:`, data);
    return data;
  } catch (error) {
    console.error(`Lỗi tại ${url}:`, error);
    throw error;
  }
}

// Hàm xuất dữ liệu ra Excel
function exportToExcel(books, genreFilter = '') {
  // Kiểm tra xem XLSX có sẵn không
  if (typeof XLSX === 'undefined') {
    Swal.fire({
      icon: 'error',
      title: 'Lỗi',
      text: 'Thư viện XLSX chưa được tải. Vui lòng thử lại!',
      confirmButtonText: 'OK'
    });
    throw new Error('Thư viện XLSX không có sẵn');
  }

  // Lọc sách theo thể loại nếu có
  const filteredBooks = genreFilter
    ? books.filter(book => book.genre.split(',').map(g => g.trim()).includes(genreFilter))
    : books;

  // Chuẩn bị dữ liệu JSON cho Excel
  const data = filteredBooks.map(book => ({
    ID: book.id,
    Title: book.title,
    Description: book.description,
    Author: book.author,
    Genre: book.genre,
    Tags: book.tags,
    'Target Audience': book.targetAudience,
    'Age Range': book.ageRange,
    Difficulty: book.difficulty
  }));

  // Tạo worksheet và workbook
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Books');

  // Định dạng tiêu đề cột
  worksheet['!cols'] = [
    { wch: 10 }, // ID
    { wch: 30 }, // Title
    { wch: 50 }, // Description
    { wch: 20 }, // Author
    { wch: 20 }, // Genre
    { wch: 30 }, // Tags
    { wch: 20 }, // Target Audience
    { wch: 15 }, // Age Range
    { wch: 15 }  // Difficulty
  ];

  // Thêm tiêu đề và ngày xuất
  const date = new Date().toLocaleDateString('vi-VN').replace(/\//g, '-');
  const titleSheet = XLSX.utils.aoa_to_sheet([
    ['Thống Kê Sách'],
    [`Ngày xuất: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`],
    [`Số lượng sách: ${filteredBooks.length}`]
  ]);
  XLSX.utils.book_append_sheet(workbook, titleSheet, 'Info');

  // Xuất file Excel
  const fileName = genreFilter ? `books_${genreFilter}_${date}.xlsx` : `books_all_${date}.xlsx`;
  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.URL.revokeObjectURL(url);

  return { count: filteredBooks.length, fileName }; // Trả về số lượng sách và tên file
}

// Hàm xử lý xuất dữ liệu
async function handleExportData() {
  try {
    // Hiển thị loading trong dropdown
    const genreSelect = document.getElementById('genreSelect');
    genreSelect.innerHTML = '<option value="">Đang tải...</option>';
    document.getElementById('exportDataPopup').classList.remove('hidden');

    // Lấy dữ liệu sách từ API getbook
    const books = await fetchApi('https://book-filter.project.io.vn/backend/res/getbook', { method: 'GET' });

    // Lấy danh sách thể loại từ API getStatisticsCategory
    const categoryData = await fetchApi('https://book-filter.project.io.vn/backend/res/getStatisticsCategory');
    const genres = Object.keys(categoryData).sort();

    // Cập nhật dropdown thể loại
    genreSelect.innerHTML = '<option value="">Tất cả</option>';
    genres.forEach(genre => {
      const option = document.createElement('option');
      option.value = genre;
      option.textContent = genre;
      genreSelect.appendChild(option);
    });

    // Định nghĩa date cho tên file
    const date = new Date().toLocaleDateString('vi-VN').replace(/\//g, '-');

    // Xử lý nút Hủy
    document.getElementById('cancelExportData').onclick = () => {
      document.getElementById('exportDataPopup').classList.add('hidden');
    };

    // Xử lý nút Xuất
    document.getElementById('confirmExportData').onclick = () => {
      const selectedGenre = genreSelect.value;
      try {
        const { count: exportedCount, fileName } = exportToExcel(books, selectedGenre);
        document.getElementById('exportDataPopup').classList.add('hidden');
        Swal.fire({
          icon: 'success',
          title: 'Thành công',
          text: `Đã xuất ${exportedCount} sách vào file ${fileName}`,
          confirmButtonText: 'OK'
        });
      } catch (error) {
        console.error('Lỗi khi xuất Excel:', error);
        document.getElementById('exportDataPopup').classList.add('hidden');
        Swal.fire({
          icon: 'error',
          title: 'Lỗi',
          text: 'Không thể xuất file Excel. Vui lòng thử lại!',
          confirmButtonText: 'OK'
        });
      }
    };
  } catch (error) {
    console.error('Lỗi khi xuất dữ liệu:', error);
    document.getElementById('exportDataPopup').classList.add('hidden');
    Swal.fire({
      icon: 'error',
      title: 'Thất bại',
      text: 'Không thể lấy dữ liệu sách hoặc thể loại! Vui lòng kiểm tra kết nối và thử lại.',
      confirmButtonText: 'OK'
    });
  }
}

// Gắn sự kiện cho nút Xuất dữ liệu
document.addEventListener('DOMContentLoaded', () => {
  const exportDataButton = document.getElementById('exportDataButton');
  if (exportDataButton) {
    exportDataButton.addEventListener('click', handleExportData);
  } else {
    console.error('Không tìm thấy nút exportDataButton');
  }
});
    // Gán sự kiện click cho nút logout
    document.getElementById("logoutButton").addEventListener("click", logout);