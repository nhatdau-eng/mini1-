import { formatCurrency, calculateVIPMarkup } from './mathUtils.js';
import { initialCinemasData, initialMoviesData, initialTransactionHistory, referralTree } from './appState.js';

// Quản lý State ứng dụng trong bộ nhớ tạm (RAM)
let cinemas = JSON.parse(localStorage.getItem('mega_cinemas')) || initialCinemasData;
let transactions = JSON.parse(localStorage.getItem('mega_transactions')) || initialTransactionHistory;
let movies = [...initialMoviesData];

let currentRoom = 0;
let selectedSeats = []; // Mảng chứa các ghế đang chọn dạng: { rowIndex, colIndex, type }

// ==========================================
// ADM-01: PHÁ VỠ HÀM THƯỢNG ĐẾ (SINGLE RESPONSIBILITY)
// ==========================================
function calculateTotal() {
    const activeMovie = movies.find(m => m.roomIndex === currentRoom);
    return selectedSeats.reduce((sum, seat) => {
        const price = seat.type === 2 ? calculateVIPMarkup(activeMovie.basePrice) : activeMovie.basePrice;
        return sum + price;
    }, 0);
}

function updateStorage() {
    localStorage.setItem('mega_cinemas', JSON.stringify(cinemas));
    localStorage.setItem('mega_transactions', JSON.stringify(transactions));
}

function renderRoomTabs() {
    const container = document.getElementById('room-tabs');
    container.innerHTML = cinemas.map((_, idx) => 
        `<button class="btn-tab ${idx === currentRoom ? 'active' : ''}" data-idx="${idx}">Phòng ${idx + 1}</button>`
    ).join('');
}

function renderSeats() {
    const container = document.getElementById('seating-container');
    container.innerHTML = '';
    
    // ADM-03: Đọc an toàn từ mảng 3 chiều phòng hiện tại
    const targetRoomSeats = cinemas[currentRoom];
    
    targetRoomSeats.forEach((row, rIdx) => {
        const rowElement = document.createElement('div');
        rowElement.className = 'seat-row';
        
        row.forEach((status, cIdx) => {
            const btn = document.createElement('button');
            const seatCode = `${String.fromCharCode(65 + rIdx)}${cIdx + 1}`;
            btn.innerText = seatCode;
            
            // Tìm xem ghế có đang nằm trong giỏ chọn tạm thời không
            const isSelecting = selectedSeats.some(s => s.rIdx === rIdx && s.cIdx === cIdx);
            btn.className = `seat status-${isSelecting ? 3 : status}`;
            
            if (status !== 1) {
                btn.onclick = () => handleSeatToggle(rIdx, cIdx, status);
            }
            rowElement.appendChild(btn);
        });
        container.appendChild(rowElement);
    });
    
    // Đồng bộ tên phim đang chiếu ở phòng này lên giao diện
    const activeMovie = movies.find(m => m.roomIndex === currentRoom);
    document.getElementById('display-movie-name').innerText = `Phim: ${activeMovie ? activeMovie.name : 'Chưa xếp lịch'}`;
}

// ==========================================
// ADM-02: TRIỆT TIÊU BẪY THAM CHIẾU (DEEP CLONE) & CHỐT ĐƠN
// ==========================================
function handleSeatToggle(rIdx, cIdx, status) {
    const existIdx = selectedSeats.findIndex(s => s.rIdx === rIdx && s.cIdx === cIdx);
    if (existIdx > -1) {
        selectedSeats.splice(existIdx, 1);
    } else {
        selectedSeats.push({ rIdx, cIdx, type: status });
    }
    renderSeats();
    updateCartUI();
}

function updateCartUI() {
    const detailsContainer = document.getElementById('cart-details');
    if (selectedSeats.length === 0) {
        detailsContainer.innerText = 'Chưa chọn ghế nào.';
        document.getElementById('total-price').innerText = formatCurrency(0);
        return;
    }
    
    detailsContainer.innerHTML = selectedSeats.map(s => {
        const code = `${String.fromCharCode(65 + s.rIdx)}${s.cIdx + 1}`;
        return `<div>• Ghế [${code}] - Loại: ${s.type === 2 ? 'VIP' : 'Thường'}</div>`;
    }).join('');
    
    document.getElementById('total-price').innerText = formatCurrency(calculateTotal());
}

document.getElementById('btn-checkout').onclick = () => {
    const customerName = document.getElementById('customer-name').value.trim();
    if (!customerName || selectedSeats.length === 0) {
        alert("Vui lòng điền tên khách hàng và chọn ít nhất 1 ghế!");
        return;
    }

    const activeMovie = movies.find(m => m.roomIndex === currentRoom);
    
    // KỸ THUẬT DEEP CLONE ĐỂ TRÁNH BẪY GHOST CART (THAM CHIẾU)
    const seatsSnapshot = JSON.parse(JSON.stringify(selectedSeats));
    const finalTotal = calculateTotal();

    // Tạo bản ghi giao dịch mới tinh biệt lập vùng nhớ
    const newTx = {
        id: `TX${Date.now().toString().slice(-4)}`,
        customer: customerName,
        movie: activeMovie.name,
        seats: seatsSnapshot.map(s => `${String.fromCharCode(65 + s.rIdx)}${s.cIdx + 1}`),
        total: finalTotal,
        isVIP: seatsSnapshot.some(s => s.type === 2)
    };

    // Cập nhật trạng thái mảng 3 chiều: chuyển các ghế đang chọn thành Đã Bán (1)
    selectedSeats.forEach(s => { cinemas[currentRoom][s.rIdx][s.cIdx] = 1; });
    
    // Cộng dồn doanh thu cho phim trực tiếp trên RAM
    activeMovie.revenue += finalTotal;

    transactions.push(newTx);
    selectedSeats = [];
    document.getElementById('customer-name').value = '';
    
    updateStorage();
    renderSeats();
    updateCartUI();
    renderAdminDashboard();
    renderDataStreamReports();
};

// ==========================================
// ADM-04: TÌM KIẾM & SẮP XẾP PHIM (NÉ BẪY SORT)
// ==========================================
function renderAdminDashboard() {
    const searchKey = document.getElementById('search-movie').value.toLowerCase();
    const sortCriteria = document.getElementById('sort-criteria').value;

    // 1. Thực hiện tìm kiếm lọc chuỗi an toàn
    let displayMovies = movies.filter(m => m.name.toLowerCase().includes(searchKey));

    // 2. Sắp xếp với Callback function tường minh loại bỏ bẫy sắp xếp chuỗi unicode
    if (sortCriteria === 'name') {
        displayMovies.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortCriteria === 'revenue') {
        displayMovies.sort((a, b) => b.revenue - a.revenue); // Phép trừ đảm bảo so sánh số học
    }

    const tbody = document.getElementById('movie-tbody');
    tbody.innerHTML = displayMovies.map(m => `
        <tr>
            <td><strong>${m.id}</strong></td>
            <td>${m.name}</td>
            <td>${formatCurrency(m.basePrice)}</td>
            <td style="color:var(--success); font-weight:600;">${formatCurrency(m.revenue)}</td>
        </tr>
    `).join('');
}

// Lắng nghe sự kiện tương tác của Admin Panel
document.getElementById('search-movie').oninput = renderAdminDashboard;
document.getElementById('sort-criteria').onchange = renderAdminDashboard;

// ==========================================
// ADM-05: CHIẾN DỊCH THANH LỌC DATASTREAM (MODERN METHODS)
// ==========================================
function renderDataStreamReports() {
    // 1. Dùng filter() bóc tách danh sách đơn hàng có yếu tố VIP
    const vipOrders = transactions.filter(tx => tx.isVIP);
    document.getElementById('report-vip-count').innerText = `${vipOrders.length} Đơn`;

    // 2. Dùng reduce() tính tổng doanh thu tức thời của rạp trong ngày
    const totalRevenue = transactions.reduce((sum, tx) => sum + tx.total, 0);
    document.getElementById('report-total-rev').innerText = formatCurrency(totalRevenue);

    // 3. Dùng map() biến đổi dữ liệu thành phôi in vé tinh giản
    const printContainer = document.getElementById('report-print-tickets');
    const ticketDrafts = transactions.map(tx => `<div>🎟️ KH: <b>${tx.customer}</b> | Vé: [${tx.seats.join(',')}]</div>`);
    printContainer.innerHTML = ticketDrafts.length ? ticketDrafts.join('') : 'Chưa có phôi vé phát sinh.';
}

// ==========================================
// ADM-07: ĐỆ QUY DUYỆT CÂY (REFERRAL POINTS)
// ==========================================
function calculateReferralPoints(node, targetId, currentDepth = -1) {
    // Bảng cấu hình điểm thưởng theo khoảng cách thế hệ (Cấp độ sâu)
    const pointsConfig = { 0: 10, 1: 5, 2: 2 };

    // Trường hợp 1: Tìm thấy Node mục tiêu hoặc đang ở nhánh con cháu của node mục tiêu
    if (node.id === targetId || currentDepth >= 0) {
        let pointsEarned = 0;
        if (currentDepth >= 0) {
            pointsEarned = pointsConfig[currentDepth] || 0;
        }

        // Base case (Điều kiện dừng): Nếu đây là nút lá (không có con), kết thúc và trả điểm về
        if (!node.children || node.children.length === 0) {
            return pointsEarned;
        }

        // Bước đệ quy (Recursive step): Đi sâu xuống các tầng con tiếp theo và cộng dồn ngược lên
        return pointsEarned + node.children.reduce((accumulator, child) => {
            return accumulator + calculateReferralPoints(child, targetId, currentDepth + 1);
        }, 0);
    }

    // Trường hợp 2: Chưa tìm thấy Node mục tiêu, tiếp tục dùng reduce để quét diện rộng các nhánh cây
    if (node.children && node.children.length > 0) {
        return node.children.reduce((accumulator, child) => {
            return accumulator + calculateReferralPoints(child, targetId, currentDepth);
        }, 0);
    }

    return 0; // Trả về 0 nếu ID không tồn tại
}

// Trực quan hóa cây Referral ra dạng văn bản text-tree đơn giản
function visualizeTree(node, prefix = "") {
    let output = `${prefix}└── ${node.name} (${node.id})\n`;
    if (node.children) {
        node.children.forEach(child => {
            output += visualizeTree(child, prefix + "    ");
        });
    }
    return output;
}

document.getElementById('btn-calc-points').onclick = () => {
    const selectedId = document.getElementById('customer-node-select').value;
    const finalPoints = calculateReferralPoints(referralTree, selectedId);
    document.getElementById('referral-points-result').innerText = finalPoints;
};

// ==========================================
// ĐIỀU KHIỂN & KHỞI CHẠY HỆ THỐNG (INITIALIZE)
// ==========================================
document.getElementById('room-tabs').onclick = (e) => {
    if (e.target.classList.contains('btn-tab')) {
        currentRoom = parseInt(e.target.dataset.idx);
        selectedSeats = []; // Đổi phòng thì xóa giỏ hàng tạm phòng cũ để tránh bẫy lệch tọa độ
        renderRoomTabs();
        renderSeats();
        updateCartUI();
    }
};

window.onload = () => {
    renderRoomTabs();
    renderSeats();
    updateCartUI();
    renderAdminDashboard();
    renderDataStreamReports();
    document.getElementById('tree-visualization').innerText = visualizeTree(referralTree);
};