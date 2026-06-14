// ADM-06: File Thư viện Hàm tiện ích độc lập (Utils)
export const formatCurrency = (amount, currency = "VND") => {
    if (typeof amount !== 'number' || isNaN(amount)) return "0 VND";
    if (currency === "VND") {
        return amount.toLocaleString('vi-VN') + " VND";
    }
    return amount.toLocaleString('en-US') + ` ${currency}`;
};

export const calculateVIPMarkup = (basePrice, markupRate = 1.5) => {
    return basePrice * markupRate;
};