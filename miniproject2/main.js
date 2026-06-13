const BASE_PRICE = 80000; // Giá vé gốc cho ghế thường

// Định nghĩa mã trạng thái ghế
const SEAT_EMPTY = 0;
const SEAT_SOLD = 1;
const SEAT_VIP = 2;
const SEAT_SELECTING = 3; // Trạng thái tạm thời trên UI/RAM khi click

// Cấu trúc sơ đồ mặc định (Hàng dọc A->E tương ứng 0->4, Hàng ngang 1->8)
// Giả định: Hàng cuối cùng (Mã index 4) là hàng VIP
const DEFAULT_MAP = [
    [0, 0, 1, 0, 0, 1, 0, 0], // Hàng A (Thường)
    [0, 0, 0, 0, 0, 0, 0, 0], // Hàng B (Thường)
    [0, 1, 0, 0, 0, 0, 1, 0], // Hàng C (Thường)
    [0, 0, 0, 0, 0, 0, 0, 0], // Hàng D (Thường)
    [2, 2, 2, 2, 2, 2, 2, 2]  // Hàng E (VIP)
];

// Khởi tạo trạng thái ứng dụng (State)
let seatingData = JSON.parse(localStorage.getItem('seatingMap')) || DEFAULT_MAP;
let revenueHistory = JSON.parse(localStorage.getItem('revenueHistory')) || [];
let selectedSeats = []; // Lưu trữ tọa độ các ghế đang chọn: [{row: x, col: y, type: type}]

// ==========================================
// POS-02: RENDER GIAO DIỆN SƠ ĐỒ GHẾ ĐỘNG
// ==========================================
function renderSeatingMap() {
    const mapContainer = document.getElementById('seating-map');
    mapContainer.innerHTML = ''; // Reset UI

    seatingData.forEach((rowArray, rowIndex) => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'row';

        // Đổi chỉ số index thành ký tự chữ cái A, B, C, D, E...
        const rowLabel = String.fromCharCode(65 + rowIndex); 

        rowArray.forEach((seatStatus, colIndex) => {
            const seatButton = document.createElement('button');
            const seatName = `${rowLabel}${colIndex + 1}`;
            seatButton.innerText = seatName;

            // Toán tử 3 ngôi (Ternary) phân cấp class theo trạng thái dữ liệu
            seatButton.className = `seat ${
                seatStatus === SEAT_EMPTY ? 'empty' :
                seatStatus === SEAT_VIP ? 'vip' :
                seatStatus === SEAT_SELECTING ? 'selecting' : 'sold'
            }`;

            // Gắn sự kiện Click cho ghế trống hoặc ghế VIP (POS-03)
            if (seatStatus !== SEAT_SOLD) {
                seatButton.addEventListener('click', () => handleSeatClick(rowIndex, colIndex));
            } else {
                seatButton.disabled = true;
            }

            rowDiv.appendChild(seatButton);
        });

        mapContainer.appendChild(rowDiv);
    });
}

// ==========================================
// POS-03 & POS-04: XỬ LÝ CHỌN GHẾ & TÍNH TIỀN (REDUCE & SWITCH-CASE)
// ==========================================
function handleSeatClick(row, col) {
    const currentStatus = seatingData[row][col];

    if (currentStatus === SEAT_EMPTY || currentStatus === SEAT_VIP) {
        // Chuyển sang trạng thái Đang chọn
        seatingData[row][col] = SEAT_SELECTING;
        selectedSeats.push({ row, col, originalType: currentStatus });
    } else if (currentStatus === SEAT_SELECTING) {
        // Tìm lại loại ghế gốc để khôi phục
        const seatIndex = selectedSeats.findIndex(s => s.row === row && s.col === col);
        const originalType = selectedSeats[seatIndex].originalType;
        
        seatingData[row][col] = originalType; // Trả lại trạng thái cũ
        selectedSeats.splice(seatIndex, 1);   // Xóa khỏi danh sách chọn
    }

    renderSeatingMap(); // Render lại UI map
    updateCart();       // Cập nhật giỏ hàng
}

function calculateSeatPrice(type) {
    // POS-04: Áp dụng Switch-Case tính giá vé
    switch (type) {
        case SEAT_EMPTY: // Ghế thường
            return BASE_PRICE;
        case SEAT_VIP:   // Ghế VIP hệ số 1.5
            return BASE_PRICE * 1.5;
        default:
            return BASE_PRICE;
    }
}

function updateCart() {
    const cartDetails = document.getElementById('cart-details');
    const totalPriceEl = document.getElementById('total-price');

    if (selectedSeats.length === 0) {
        cartDetails.innerHTML = 'Chưa có ghế nào được chọn.';
        totalPriceEl.innerText = '0';
        return;
    }

    // Hiển thị chi tiết danh sách chọn ra DOM
    let htmlDetails = '<ul>';
    selectedSeats.forEach(seat => {
        const rowLabel = String.fromCharCode(65 + seat.row);
        const seatName = `${rowLabel}${seat.col + 1}`;
        const typeName = seat.originalType === SEAT_VIP ? 'VIP' : 'Thường';
        htmlDetails += `<li>Ghế <strong>${seatName}</strong> (${typeName}) - ${calculateSeatPrice(seat.originalType).toLocaleString()} VNĐ</li>`;
    });
    htmlDetails += '</ul>';
    cartDetails.innerHTML = htmlDetails;

    // POS-03: Dùng .reduce() tính tổng tiền real-time
    const totalAmount = selectedSeats.reduce((sum, seat) => {
        return sum + calculateSeatPrice(seat.originalType);
    }, 0);

    totalPriceEl.innerText = totalAmount.toLocaleString();
}

// ==========================================
// POS-05 & POS-08: XÁC NHẬN THANH TOÁN & STORAGE API
// ==========================================
document.getElementById('btn-checkout').addEventListener('click', () => {
    try {
        // Validation: Bắt lỗi giỏ hàng rỗng bằng try...catch
        if (selectedSeats.length === 0) {
            throw new Error("Không thể thanh toán! Vui lòng chọn ít nhất một ghế.");
        }

        // Kiểm tra xem có ghế VIP nào trong danh sách đang chọn không
        const hasVipSeat = selectedSeats.some(seat => seat.originalType === SEAT_VIP);
        if (hasVipSeat) {
            const adminPass = prompt("Hệ thống phát hiện ghế VIP. Vui lòng nhập mã xác thực ADMIN để tiếp tục:");
            if (adminPass !== "admin123") {
                alert("Mã xác thực không đúng! Giao dịch bị từ chối.");
                return;
            }
        }

        // Hiển thị confirm xác nhận của hệ thống POS
        const isConfirmed = confirm("Xác nhận in vé và thu tiền khách hàng?");
        if (!isConfirmed) return;

        // Tính tổng tiền đơn hàng này để đẩy vào lịch sử doanh thu
        const finalAmount = selectedSeats.reduce((sum, seat) => sum + calculateSeatPrice(seat.originalType), 0);
        revenueHistory.push(finalAmount);

        // Chuyển tất cả trạng thái ghế từ Đang chọn (3) thành Đã bán (1)
        selectedSeats.forEach(seat => {
            seatingData[seat.row][seat.col] = SEAT_SOLD;
        });

        // Reset giỏ hàng trên RAM
        selectedSeats = [];

        // POS-08: Đồng bộ hóa dữ liệu xuống LocalStorage
        saveData();

        // Cập nhật lại toàn bộ UI
        renderSeatingMap();
        updateCart();
        drawChart(); // Vẽ lại biểu đồ thống kê tức thời

        alert("Thanh toán thành công! Vé đã được xuất.");

    } catch (error) {
        alert(error.message); // Hiển thị thông báo lỗi thân thiện bắt được từ catch
    }
});

function saveData() {
    localStorage.setItem('seatingMap', JSON.stringify(seatingData));
    localStorage.setItem('revenueHistory', JSON.stringify(revenueHistory));
}

// ==========================================
// POS-06: THUẬT TOÁN NÂNG CAO - AUTO-PICK (TÌM GHẾ KỀ NHAU)
// ==========================================
function findContiguousSeats(neededCount) {
    // Duyệt qua từng hàng từ trên xuống dưới
    for (let r = 0; r < seatingData.length; r++) {
        let count = 0;
        let startingCol = -1;

        // Duyệt qua từng ghế trong hàng đó từ trái qua phải
        for (let c = 0; c < seatingData[r].length; c++) {
            // Nếu ghế trống hoặc ghế VIP (Nghĩa là chưa bị bán và không ở trạng thái đang chọn bận)
            if (seatingData[r][c] === SEAT_EMPTY || seatingData[r][c] === SEAT_VIP) {
                if (count === 0) startingCol = c; // Đánh dấu điểm bắt đầu chuỗi kề nhau
                count++;

                // Nếu tìm đủ số lượng kề nhau yêu cầu
                if (count === neededCount) {
                    let result = [];
                    for (let i = 0; i < neededCount; i++) {
                        result.push({ row: r, col: startingCol + i });
                    }
                    return result; // Trả về mảng tọa độ các ghế thỏa mãn ngay lập tức
                }
            } else {
                // Bị ngắt quãng bởi ghế đã bán, reset bộ đếm chuỗi liên tiếp
                count = 0;
                startingCol = -1;
            }
        }
    }
    return null; // Không tìm thấy chuỗi ghế trống liên tiếp đáp ứng đủ N
}

document.getElementById('btn-autopick').addEventListener('click', () => {
    const neededCount = parseInt(document.getElementById('autopick-count').value) || 1;
    
    // Reset các ghế đang chọn hiện tại về trạng thái ban đầu trước khi chạy auto-pick mới
    while(selectedSeats.length > 0) {
        const seat = selectedSeats[0];
        handleSeatClick(seat.row, seat.col);
    }

    const seatsFound = findContiguousSeats(neededCount);

    if (seatsFound) {
        // Tự động kích hoạt hành vi click chọn lên các tọa độ tìm được
        seatsFound.forEach(seat => {
            handleSeatClick(seat.row, seat.col);
        });
    } else {
        alert(`Không tìm thấy block ${neededCount} ghế trống nằm liền kề nhau trên cùng một hàng.`);
    }
});

// ==========================================
// POS-07: ĐỒ HỌA CANVAS - VẼ BIỂU ĐỒ THỐNG KÊ DOANH THU REAL-TIME
// ==========================================
function drawChart() {
    const canvas = document.getElementById('revenueChart');
    if (!canvas.getContext) return;
    const ctx = canvas.getContext('2d');

    // Xóa bản vẽ cũ để vẽ mới (Clear Canvas)
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Cấu hình các thông số căn lề đồ họa
    const padding = 40;
    const chartHeight = canvas.height - 2 * padding;
    const chartWidth = canvas.width - 2 * padding;

    // Trục tọa độ (X và Y)
    ctx.beginPath();
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding); // Trục đứng Y
    ctx.lineTo(canvas.width - padding, canvas.height - padding); // Trục ngang X
    ctx.stroke();

    if (revenueHistory.length === 0) {
        ctx.font = "14px Arial";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText("Chưa có dữ liệu giao dịch. Vui lòng thanh toán đơn hàng để xem đồ thị.", padding + 50, canvas.height / 2);
        return;
    }

    // Tìm giá trị doanh thu lớn nhất để làm quy chuẩn scale chiều cao của cột (Tránh tràn khung Canvas)
    const maxRevenue = Math.max(...revenueHistory, 100000); 

    // Cấu hình kích thước thanh biểu đồ cột
    const barGap = 15;
    const totalGapsWidth = barGap * (revenueHistory.length - 1);
    const barWidth = (chartWidth - totalGapsWidth) / revenueHistory.length;

    // Tiến hành vẽ từng cột dựa trên mảng dữ liệu lịch sử thanh toán
    revenueHistory.forEach((rev, index) => {
        // Tính toán tỉ lệ chiều cao cột dựa trên giá trị maxRevenue tương đối
        const calculatedBarHeight = (rev / maxRevenue) * chartHeight;
        
        // Tọa độ góc trên bên trái của cột hình chữ nhật
        const x = padding + index * (barWidth + barGap);
        const y = canvas.height - padding - calculatedBarHeight;

        // Đổ màu cột (Hiệu ứng màu Gradient hoặc solid hiện đại)
        ctx.fillStyle = "#6366f1"; 
        ctx.fillRect(x, y, barWidth, calculatedBarHeight);

        // Hiển thị nhãn số tiền phía trên đầu mỗi cột
        ctx.fillStyle = "#1e293b";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";
        ctx.fillText(`${(rev/1000).toFixed(0)}k`, x + barWidth / 2, y - 5);

        // Hiển thị số thứ tự lượt (Lượt 1, Lượt 2...) phía dưới chân cột
        ctx.fillStyle = "#64748b";
        ctx.font = "10px Arial";
        ctx.fillText(`Lần ${index + 1}`, x + barWidth / 2, canvas.height - padding + 15);
    });
}

// ==========================================
// KHỞI CHẠY ỨNG DỤNG LẦN ĐẦU (F5 TẢI TRANG)
// ==========================================
window.onload = function() {
    renderSeatingMap();
    updateCart();
    drawChart(); // Tự động lấy data từ localStorage ra vẽ lại biểu đồ khi F5 (POS-08)
};