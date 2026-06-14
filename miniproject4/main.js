// ==========================================
// OOP-01 & OOP-02: THỰC THỂ MOVIE (ĐÓNG GÓI + SETTER BIẾN ĐỘNG)
// ==========================================
export class Movie {
    #basePrice; // Thuộc tính Private ngăn chặn việc sửa giá vé âm bừa bãi

    constructor(id = "M-UNKNOWN", title = "Phim Chưa Đặt Tên", basePrice = 60000) {
        this.id = id;
        this.title = title;
        // Gọi setter ngay trong constructor để kích hoạt logic kiểm duyệt dữ liệu đầu vào
        this.basePrice = basePrice; 
    }

    get basePrice() {
        return this.#basePrice;
    }

    set basePrice(newPrice) {
        // Tránh lỗi "Cánh cửa mở cho mọi giá trị"
        if (typeof newPrice !== "number" || newPrice < 0) {
            console.warn(`[Cảnh báo] Giá vé ${newPrice} không hợp lệ. Tự động đưa về mức tối thiểu: 60,000 VND.`);
            this.#basePrice = 60000;
        } else {
            this.#basePrice = newPrice;
        }
    }
}

// ==========================================
// OOP-01, OOP-02 & OOP-03: THỰC THỂ ROOM (SƠ ĐỒ GHẾ PRIVATE + LOGIC NỘI BỘ)
// ==========================================
export class Room {
    #seatMap; // Đóng gói sơ đồ ghế bảo mật cao, không cho phép can thiệp trực tiếp bừa bãi

    constructor(roomId = "R-UNKNOWN", rows = 3, cols = 5) {
        this.roomId = roomId;
        this.rows = rows;
        this.cols = cols;
        // Khởi tạo mảng 2 chiều mặc định: 0 = Trống, 2 = VIP (Ví dụ hàng cuối là VIP)
        this.#seatMap = Array.from({ length: rows }, (_, rIdx) => 
            Array.from({ length: cols }, () => (rIdx === rows - 1 ? 2 : 0))
        );
    }

    // Getter an toàn: Chỉ trả ra bản sao (Deep copy) để bên ngoài có thể đọc sơ đồ render UI 
    // nhưng không thể trực tiếp thao tác biến đổi cấu trúc mảng private gốc
    get seatMapSnapshot() {
        return JSON.parse(JSON.stringify(this.#seatMap));
    }

    // OOP-03: Trao quyền cho đối tượng - Logic tự đặt ghế nội bộ
    bookSeat(rowIndex, colIndex) {
        // Kiểm tra biên an toàn (Index out of bounds)
        if (rowIndex < 0 || rowIndex >= this.rows || colIndex < 0 || colIndex >= this.cols) {
            return { success: false, msg: "Tọa độ ghế nằm ngoài phạm vi phòng chiếu!" };
        }

        const currentStatus = this.#seatMap[rowIndex][colIndex];

        if (currentStatus === 1) {
            return { success: false, msg: "Ghế này đã bị người khác đặt trước đó!" };
        }

        // Lưu lại loại ghế gốc (Thường hoặc VIP) trước khi đổi trạng thái sang Đã bán (1)
        const originalType = currentStatus;
        this.#seatMap[rowIndex][colIndex] = 1; 

        return { success: true, originalType: originalType };
    }
}

// ==========================================
// OOP-04: THỰC THỂ TICKET (MÔ HÌNH HÓA ĐƠN VÉ)
// ==========================================
export class Ticket {
    constructor(ticketId, movieTitle, roomId, seatCode, finalPrice, customerName) {
        this.ticketId = ticketId;
        this.movieTitle = movieTitle;
        this.roomId = roomId;
        this.seatCode = seatCode;
        this.finalPrice = finalPrice;
        this.customerName = customerName;
        this.bookingTime = new Date().toLocaleTimeString('vi-VN');
    }
}

// ==========================================
// OOP-04 & OOP-06: THỰC THỂ BOOKING SYSTEM (ĐIỀU PHỐI LIÊN ĐỐI TƯỢNG)
// ==========================================
export class BookingSystem {
    #transactionHistory = []; // Lịch sử giao dịch private phòng chống thay đổi dữ liệu hóa đơn trái phép

    constructor() {
        this.rooms = [];
        this.movies = [];
    }

    addRoom(roomObj) { if (roomObj instanceof Room) this.rooms.push(roomObj); }
    addMovie(movieObj) { if (movieObj instanceof Movie) this.movies.push(movieObj); }

    // OOP-04: Mô phỏng luồng tương tác liên đối tượng thực tế
    executeBooking(customerId, customerName, roomId, movieId, rowIndex, colIndex) {
        const room = this.rooms.find(r => r.roomId === roomId);
        const movie = this.movies.find(m => m.id === movieId);

        if (!room || !movie) return { success: false, msg: "Thông tin phòng chiếu hoặc phim không tồn tại!" };

        // Giao tiếp liên thực thể: Yêu cầu Room tự thực hiện hành vi book ghế
        const bookingResult = room.bookSeat(rowIndex, colIndex);

        if (!bookingResult.success) return bookingResult;

        // Tính toán giá vé dựa trên loại ghế mà Room trả về
        const seatPrice = bookingResult.originalType === 2 ? movie.basePrice * 1.5 : movie.basePrice;
        const seatCode = `${String.fromCharCode(65 + rowIndex)}${colIndex + 1}`;
        const generatedId = `TK${Date.now().toString().slice(-4)}`;

        // Khởi tạo thực thể Ticket từ kết quả giao dịch thành công
        const newTicket = new Ticket(generatedId, movie.title, room.roomId, seatCode, seatPrice, customerName);
        
        this.#transactionHistory.push(newTicket);
        return { success: true, ticket: newTicket };
    }

    // OOP-06: Kết hợp OOP & Phương thức mảng hiện đại để thanh lọc báo cáo doanh thu
    getDailyReport() {
        const totalRevenue = this.#transactionHistory.reduce((sum, ticket) => sum + ticket.finalPrice, 0);
        const vipTicketsCount = this.#transactionHistory.filter(ticket => ticket.seatCode.startsWith('C')).length; // Giả định hàng C là VIP
        
        return {
            totalRevenue,
            totalTicketsSold: this.#transactionHistory.length,
            tickets: [...this.#transactionHistory] // Trả về bản sao shallow copy tránh đột biến mảng gốc
        };
    }
}
import { Movie, Room, BookingSystem } from './CinemaEntities.js';

// 1. Khởi tạo và thiết lập dữ liệu mẫu chuẩn OOP (Tránh trùng lặp instance)
const coreSystem = new BookingSystem();

const movie1 = new Movie("M01", "Avengers: Endgame", 80000);
const movie2 = new Movie("M02", "Avatar: The Way of Water", 100000);
coreSystem.addMovie(movie1);
coreSystem.addMovie(movie2);

const room1 = new Room("ROOM-01", 3, 6); // Phòng 1: 3 hàng, 6 cột (Hàng C tự động là VIP)
const room2 = new Room("ROOM-02", 3, 6);
coreSystem.addRoom(room1);
coreSystem.addRoom(room2);

let selectedRoomId = "ROOM-01";
let selectedMovieId = "M01";

// ==========================================
// OOP-05: GIẢI CỨU CONTEXT "THIS" TRÊN GIAO DIỆN DOM
// ==========================================
function renderSeatingGrid() {
    const container = document.getElementById('seating-container');
    if (!container) return;
    container.innerHTML = '';

    const currentRoomInstance = coreSystem.rooms.find(r => r.roomId === selectedRoomId);
    if (!currentRoomInstance) return;

    // Đọc sơ đồ ghế thông qua snapshot đóng gói an toàn
    const layout = currentRoomInstance.seatMapSnapshot;

    layout.forEach((row, rIdx) => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'seat-row';
        rowDiv.style.display = 'flex';
        rowDiv.style.gap = '8px';
        rowDiv.style.marginBottom = '8px';

        row.forEach((status, cIdx) => {
            const btn = document.createElement('button');
            const seatCode = `${String.fromCharCode(65 + rIdx)}${cIdx + 1}`;
            btn.innerText = seatCode;
            btn.className = `seat status-${status}`;
            
            // THIẾT KẾ ĐẠT CHUẨN OOP-05:
            // Sử dụng Arrow Function để tạo sự kiện click. Vì Arrow Function không có ngữ cảnh "this" riêng, 
            // nó tự động bắt giữ (capture) và duy trì "this" chính là thực thể lớp đối tượng xung quanh nó.
            if (status !== 1) {
                btn.onclick = () => {
                    handleSeatClick(selectedRoomId, selectedMovieId, rIdx, cIdx);
                };
            } else {
                btn.disabled = true;
            }
            rowDiv.appendChild(btn);
        });
        container.appendChild(rowDiv);
    });
}

function handleSeatClick(roomId, movieId, rIdx, cIdx) {
    const customerNameInput = document.getElementById('customer-name');
    const name = customerNameInput.value.trim() || "Khách Vãng Lai";

    // Thực thi lệnh đặt vé xuyên suốt luồng tương tác giữa các thực thể trong Core System
    const result = coreSystem.executeBooking("CUST-NEW", name, roomId, movieId, rIdx, cIdx);

    if (result.success) {
        alert(`🎉 Đặt vé THÀNH CÔNG!\nMã vé: ${result.ticket.ticketId}\nGhế: ${result.ticket.seatCode}\nGiá: ${result.ticket.finalPrice.toLocaleString()} VND`);
        customerNameInput.value = ''; // Reset form nhập tên
        
        // Cập nhật lại toàn bộ trạng thái giao diện theo dữ liệu thực thể mới nhất
        renderSeatingGrid();
        refreshAdminDashboardReports();
    } else {
        alert(`❌ Thất bại: ${result.msg}`);
    }
}

function refreshAdminDashboardReports() {
    const report = coreSystem.getDailyReport();
    
    // Cập nhật các con số thống kê qua Modern Array Methods của OOP-06
    document.getElementById('report-total-rev').innerText = `${report.totalRevenue.toLocaleString()} VND`;
    document.getElementById('report-ticket-count').innerText = `${report.totalTicketsSold} Vé`;

    // Đổ danh sách lịch sử hóa đơn tinh sạch ra bảng điều khiển Admin
    const tbody = document.getElementById('report-transactions-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = report.tickets.map(t => `
        <tr>
            <td><b>${t.ticketId}</b></td>
            <td>${t.customerName}</td>
            <td>${t.movieTitle}</td>
            <td><span class="badge">${t.roomId} / Ghế ${t.seatCode}</span></td>
            <td style="color:#10b981; font-weight:600;">${t.finalPrice.toLocaleString()} VND</td>
        </tr>
    `).join('');
}

// Lắng nghe điều phối từ các nút điều khiển chuyển đổi trên màn hình
window.initApplication = () => {
    renderSeatingGrid();
    refreshAdminDashboardReports();

    document.getElementById('room-select').onchange = (e) => {
        selectedRoomId = e.target.value;
        renderSeatingGrid();
    };

    document.getElementById('movie-select').onchange = (e) => {
        selectedMovieId = e.target.value;
        renderSeatingGrid();
    };
};