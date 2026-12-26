"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
var app_1 = require("firebase-admin/app");
var firestore_1 = require("firebase-admin/firestore");
var path_1 = require("path");
var fs_1 = require("fs");
if (!(0, app_1.getApps)().length) {
    try {
        var credPath = path_1.default.join(process.cwd(), '../firebase_credentials.json');
        if (fs_1.default.existsSync(credPath)) {
            var serviceAccount = JSON.parse(fs_1.default.readFileSync(credPath, 'utf8'));
            (0, app_1.initializeApp)({
                credential: (0, app_1.cert)(serviceAccount),
            });
            console.log('Firebase Admin initialized successfully.');
        }
        else {
            console.warn("File firebase_credentials.json kh\u00F4ng t\u1ED3n t\u1EA1i t\u1EA1i ".concat(credPath));
        }
    }
    catch (error) {
        console.error('Lỗi khi khởi tạo Firebase Admin:', error);
    }
}
var db = (0, firestore_1.getFirestore)();
exports.db = db;
