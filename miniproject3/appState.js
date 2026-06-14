// ADM-03: Khởi tạo cấu trúc mảng 3 chiều [Phòng][Hàng][Ghế]
// Quy ước: 0 = Ghế thường trống, 1 = Ghế đã bán, 2 = Ghế VIP trống
export const initialCinemasData = [
    [ // Phòng chiếu Số 1 (Index 0) - Chuyên chiếu phim Avengers
        [0, 0, 1, 0, 0], 
        [2, 2, 0, 2, 2]  
    ],
    [ // Phòng chiếu Số 2 (Index 1) - Chuyên chiếu phim Avatar
        [0, 1, 0, 1, 0], 
        [2, 2, 2, 2, 2]  
    ],
    [ // Phòng chiếu Số 3 (Index 2) - Chuyên chiếu phim Inside Out
        [0, 0, 0, 0, 0], 
        [0, 0, 1, 0, 0]  
    ]
];

// Danh sách phim cấu trúc Object phẳng kết nối trực tiếp với Đa phòng chiếu
export const initialMoviesData = [
    { id: "M01", name: "Avengers: Endgame", basePrice: 80000, roomIndex: 0, revenue: 12000000 },
    { id: "M02", name: "Avatar: The Way of Water", basePrice: 100000, roomIndex: 1, revenue: 24500000 },
    { id: "M03", name: "Inside Out 2", basePrice: 75000, roomIndex: 2, revenue: 8500000 }
];

// Mock Data Lịch sử giao dịch quy mô lớn ban đầu
export const initialTransactionHistory = [
    { id: "TX9901", customer: "Nguyễn Minh Hoàng", movie: "Avatar: The Way of Water", seats: ["B1", "B2"], total: 300000, isVIP: true },
    { id: "TX9902", customer: "Phạm Thùy Linh", movie: "Avengers: Endgame", seats: ["A3"], total: 80000, isVIP: false }
];

// ADM-07: Cấu trúc hình cây đa cấp (Tree Hierarchy) của hệ thống Referral điểm thưởng
export const referralTree = {
    id: "C_UX01", name: "Khách hàng A",
    children: [
        {
            id: "C_UX02", name: "Khách hàng B",
            children: [
                { id: "C_UX04", name: "Khách hàng C", children: [] },
                { id: "C_UX05", name: "Khách hàng D", children: [] }
            ]
        },
        {
            id: "C_UX03", name: "Khách hàng E",
            children: []
        }
    ]
};
