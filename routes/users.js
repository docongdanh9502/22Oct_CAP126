var express = require('express');
var router = express.Router();
let users = require('../schemas/users');
let roles = require('../schemas/roles');
let { uploadAFileWithField, uploadMultiFilesWithField } = require('../utils/uploadHandler');
let { Authentication, Authorization } = require('../utils/authHandler');
let { Response } = require('../utils/responseHandler');

/* GET users listing. */
router.get('/', async function(req, res, next) {
  let allUsers = await users.find({isDeleted:false}).populate({
    path: 'role',
    select:'name'
  });
  res.send({
    success:true,
    data:allUsers
  });
});
router.get('/:id', async function(req, res, next) {
  // Skip if it's a special route
  if (req.params.id === 'gallery-images' || req.params.id === 'avatar') {
    return next();
  }
  
  try {
    let getUser = await users.findById(req.params.id);
    getUser = getUser.isDeleted ? new Error("ID not found") : getUser;
    res.send({
      success:true,
      data:getUser
    });
  } catch (error) {
     res.send({
      success:true,
      data:error
    });
  }
});

router.post('/', async function(req, res, next) {
  let role = req.body.role?req.body.role:"USER";
  let roleId;
  role = await roles.findOne({name:role});
  roleId = role._id;
  let newUser = new users({
    username:req.body.username,
    email:req.body.email,
    password:req.body.password,
    role:roleId
  })
  await newUser.save();
  res.send({
      success:true,
      data:newUser
    })
});
router.put('/:id', async function(req, res, next) {
  let user = await users.findById(req.params.id);
  user.email = req.body.email?req.body.email:user.email;
  user.fullName = req.body.fullName?req.body.fullName:user.fullName;
  user.password = req.body.password?req.body.password:user.password;
  await user.save()
  res.send({
      success:true,
      data:user
    })
});

// Upload avatar cho user (yêu cầu đăng nhập)
router.post('/upload-avatar', Authentication, uploadAFileWithField('avatar'), async function(req, res, next) {
  try {
    if (!req.file) {
      return Response(res, 400, false, "Vui lòng chọn file ảnh");
    }

    // Kiểm tra file có phải là ảnh không
    if (!req.file.mimetype.startsWith('image/')) {
      return Response(res, 400, false, "File phải là ảnh");
    }

    // Cập nhật avatarURL cho user
    let user = await users.findById(req.userId);
    if (!user) {
      return Response(res, 404, false, "User không tồn tại");
    }

    user.avatarURL = `/resources/images/${req.file.filename}`;
    await user.save();

    Response(res, 200, true, {
      message: "Upload avatar thành công",
      avatarURL: user.avatarURL,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        avatarURL: user.avatarURL
      }
    });
  } catch (error) {
    Response(res, 500, false, "Lỗi server: " + error.message);
  }
});

// Lấy thông tin avatar của user
router.get('/avatar/:userId', async function(req, res, next) {
  try {
    let user = await users.findById(req.params.userId).select('username avatarURL');
    if (!user) {
      return Response(res, 404, false, "User không tồn tại");
    }
    
    Response(res, 200, true, {
      username: user.username,
      avatarURL: user.avatarURL || '/default-avatar.png'
    });
  } catch (error) {
    Response(res, 500, false, "Lỗi server: " + error.message);
  }
});

// Upload 1 ảnh tổng quát (yêu cầu đăng nhập)
router.post('/upload-single-image', Authentication, uploadAFileWithField('image'), async function(req, res, next) {
  try {
    if (!req.file) {
      return Response(res, 400, false, "Vui lòng chọn file ảnh");
    }

    // Kiểm tra file có phải là ảnh không
    if (!req.file.mimetype.startsWith('image/')) {
      return Response(res, 400, false, "File phải là ảnh");
    }

    Response(res, 200, true, {
      message: "Upload ảnh thành công",
      image: {
        originalname: req.file.originalname,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
        url: `/resources/images/${req.file.filename}`
      }
    });
  } catch (error) {
    Response(res, 500, false, "Lỗi server: " + error.message);
  }
});

// Upload nhiều ảnh tổng quát (yêu cầu đăng nhập)
router.post('/upload-multiple-images', Authentication, uploadMultiFilesWithField('images'), async function(req, res, next) {
  try {
    if (!req.files || req.files.length === 0) {
      return Response(res, 400, false, "Vui lòng chọn ít nhất một file ảnh");
    }

    // Kiểm tra tất cả file có phải là ảnh không
    let invalidFiles = req.files.filter(file => !file.mimetype.startsWith('image/'));
    if (invalidFiles.length > 0) {
      return Response(res, 400, false, "Tất cả file phải là ảnh");
    }

    // Tạo danh sách URL của các ảnh đã upload
    let imageURLs = req.files.map(file => `/resources/images/${file.filename}`);

    Response(res, 200, true, {
      message: `Upload thành công ${req.files.length} ảnh`,
      count: req.files.length,
      images: imageURLs,
      files: req.files.map(file => ({
        originalname: file.originalname,
        filename: file.filename,
        size: file.size,
        mimetype: file.mimetype,
        url: `/resources/images/${file.filename}`
      }))
    });
  } catch (error) {
    Response(res, 500, false, "Lỗi server: " + error.message);
  }
});

// Lấy danh sách tất cả ảnh đã upload
router.get('/gallery-images', async function(req, res, next) {
  try {
    const fs = require('fs');
    const path = require('path');
    const imagesDir = path.join(__dirname, '../resources/images');
    
    console.log('Gallery API called, imagesDir:', imagesDir);
    
    // Kiểm tra thư mục có tồn tại không
    if (!fs.existsSync(imagesDir)) {
      console.log('Images directory does not exist');
      return Response(res, 200, true, {
        message: 'Thư mục ảnh không tồn tại',
        count: 0,
        data: {
          images: []
        }
      });
    }
    
    // Đọc danh sách file trong thư mục images
    const files = fs.readdirSync(imagesDir);
    console.log('Files found:', files.length);
    
    const imageFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
    });
    
    console.log('Image files found:', imageFiles.length);
    
    const images = imageFiles.map(file => {
      const filePath = path.join(imagesDir, file);
      const stats = fs.statSync(filePath);
      return {
        filename: file,
        url: `/resources/images/${file}`,
        size: stats.size,
        uploadDate: stats.birthtime,
        modifiedDate: stats.mtime
      };
    });
    
    // Sắp xếp theo thời gian upload mới nhất
    images.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
    
    console.log('Final images array length:', images.length);
    
    res.status(200).send({
      success: true,
      message: `Tìm thấy ${images.length} ảnh`,
      count: images.length,
      data: {
        images: images
      }
    });
  } catch (error) {
    console.error('Gallery API error:', error);
    Response(res, 500, false, "Lỗi server: " + error.message);
  }
});

module.exports = router;
