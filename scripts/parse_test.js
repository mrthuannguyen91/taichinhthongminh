const fs = require('fs');
const pdf = require('pdf-parse');

const dataBuffer = fs.readFileSync('C:/Users/Admin/Desktop/TÀI CHÍNH THÔNG MINH/Dữ liệu quá khứ/T12-2025.pdf');

pdf(dataBuffer).then(function(data) {
    console.log(data.text);
});
