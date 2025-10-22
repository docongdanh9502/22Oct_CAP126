var express = require('express');
var router = express.Router();

/* GET home page. */
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Upload Images App' });
});

// Trang upload avatar
router.get('/upload-avatar', function(req, res, next) {
  res.render('upload-avatar', { title: 'Upload Avatar' });
});

// Trang upload 1 ảnh tổng quát
router.get('/upload-single', function(req, res, next) {
  res.render('upload-single', { title: 'Upload 1 Ảnh' });
});

// Trang upload nhiều ảnh
router.get('/upload-multiple', function(req, res, next) {
  res.render('upload-multiple', { title: 'Upload Nhiều Ảnh' });
});

// Trang đăng nhập
router.get('/login', function(req, res, next) {
  res.render('login', { title: 'Đăng nhập' });
});

// Trang đăng ký
router.get('/register', function(req, res, next) {
  res.render('register', { title: 'Đăng ký' });
});

// Trang gallery xem ảnh đã upload
router.get('/gallery', function(req, res, next) {
  res.render('gallery', { title: 'Thư viện ảnh' });
});

// Trang profile user
router.get('/profile', function(req, res, next) {
  res.render('profile', { title: 'Hồ sơ cá nhân' });
});

module.exports = router;
