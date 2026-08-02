/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GoogleDriveUploadOptions {
  file?: File;
  base64Data?: string;
  filename: string;
  mimeType?: string;
  categoryName?: string;
  folderId?: string;
  folderUrl?: string;
  scriptUrl?: string; // Google Apps Script Web App Deployment URL
  productCode?: string;
  productName?: string;
}

export interface GoogleDriveUploadResult {
  success: boolean;
  fileId?: string;
  url?: string;
  driveUrl?: string;
  destinationFolder?: string;
  destinationFolderId?: string;
  message: string;
}

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * =========================================================================
 * Google Apps Script Web App - ระบบบริหารจัดการสโตร์หอพัก (Store Management API)
 * API สำหรับ อัปโหลด / ค้นหา / ลบ รูปภาพพัสดุอุปกรณ์ ใน Google Drive
 * =========================================================================
 * 
 * วิธีติดตั้งใน Google Apps Script (ทำเพียงครั้งเดียว):
 * 1. เปิดเว็บไซต์ https://script.google.com แล้วกด "โครงการใหม่" (New project)
 * 2. ลบโค้ดเดิมใน Code.gs ออกให้หมด แล้ววางโค้ดชุดนี้ทั้งหมดลงไปแทนที่
 * 3. กด "บันทึก" (Save / 💾)
 * 4. กดปุ่ม "การทำให้ใช้งานได้" (Deploy) -> เลือก "การทำให้ใช้งานได้ใหม่" (New deployment)
 * 5. เลือกประเภท (Select type): เลือก "เว็บแอป" (Web app)
 * 6. ตั้งค่าการเข้าถึง (Who has access): เลือก "ทุกคน" (Anyone) **สำคัญมาก**
 * 7. กด "การทำให้ใช้งานได้" (Deploy) แล้วกด "อนุมัติสิทธิ์" (Grant access / Allow)
 * 8. คัดลอก "URL ของเว็บแอป" (Web App URL) นำมาวางในเมนูตั้งค่าของระบบสโตร์หอพัก
 */

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "error",
        message: "No post data received"
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var data = JSON.parse(e.postData.contents);

    // =========================================================================
    // 🔴 1. ACTION: DELETE MATERIAL IMAGE FROM GOOGLE DRIVE & CATEGORY FOLDER
    // =========================================================================
    if (data.action === 'delete') {
      var fileIdToDelete = (data.fileId || "").trim();
      var imageUrl = (data.imageUrl || "").trim();
      var categoryName = (data.categoryName || "").trim();
      var targetFolderId = (data.folderId || "").trim();
      var productCode = (data.productCode || "").trim();
      var productName = (data.productName || "").trim();
      var filename = (data.filename || "").trim();

      // สกัด File ID จาก imageUrl หากไม่ได้ระบุ fileId มาโดยตรง
      if (!fileIdToDelete && imageUrl) {
        var idMatches = [
          imageUrl.match(/\\/d\\/([a-zA-Z0-9_-]+)/),
          imageUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/),
          imageUrl.match(/\\/file\\/d\\/([a-zA-Z0-9_-]+)/),
          imageUrl.match(/googleusercontent\\.com\\/d\\/([a-zA-Z0-9_-]+)/),
          imageUrl.match(/drive\\.google\\.com\\/uc\\?.*id=([a-zA-Z0-9_-]+)/)
        ];
        for (var i = 0; i < idMatches.length; i++) {
          if (idMatches[i] && idMatches[i][1]) {
            fileIdToDelete = idMatches[i][1];
            break;
          }
        }
      }

      var trashedCount = 0;
      var deletedFileIds = [];

      // [ขั้นตอนที่ 1] ลบโดยตรงผ่าน File ID
      if (fileIdToDelete && fileIdToDelete.length >= 20) {
        try {
          var fileToDelete = DriveApp.getFileById(fileIdToDelete);
          fileToDelete.setTrashed(true);
          trashedCount++;
          deletedFileIds.push(fileIdToDelete);
        } catch (err) {
          // หากหาตาม ID ตรงๆ ไม่พบ ให้ค้นหาต่อในโฟลเดอร์หมวดหมู่
        }
      }

      // [ขั้นตอนที่ 2] ค้นหาและลบในโฟลเดอร์หมวดหมู่ (Category Folder)
      if (trashedCount === 0) {
        var categoryFolder = null;

        // ดึง Folder ID จาก URL หากมีการส่ง URL ของโฟลเดอร์มา
        if (targetFolderId) {
          var matchF = targetFolderId.match(/\\/folders\\/([a-zA-Z0-9_-]+)/) || targetFolderId.match(/[?&]id=([a-zA-Z0-9_-]+)/);
          if (matchF && matchF[1]) targetFolderId = matchF[1];
        }

        // ลองค้นหาโฟลเดอร์ตาม Folder ID
        if (targetFolderId && targetFolderId.length >= 20) {
          try {
            categoryFolder = DriveApp.getFolderById(targetFolderId);
          } catch (e) {}
        }

        // ค้นหาโฟลเดอร์ตามชื่อหมวดหมู่ (categoryName) หากค้นตาม ID ไม่เจอ
        if (!categoryFolder && categoryName) {
          var parentFolder = DriveApp.getRootFolder();
          if (data.folderUrl) {
            var mainMatch = data.folderUrl.match(/\\/folders\\/([a-zA-Z0-9_-]+)/) || data.folderUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
            if (mainMatch && mainMatch[1]) {
              try { parentFolder = DriveApp.getFolderById(mainMatch[1]); } catch(e){}
            }
          }
          var subFolders = parentFolder.getFoldersByName(categoryName);
          if (subFolders.hasNext()) {
            categoryFolder = subFolders.next();
          }
        }

        // วนลูปตรวจสอบไฟล์ทั้งหมดในโฟลเดอร์หมวดหมู่
        if (categoryFolder) {
          var files = categoryFolder.getFiles();
          while (files.hasNext()) {
            var f = files.next();
            var fname = f.getName();
            var fid = f.getId();

            var isMatch = false;
            if (productCode && fname.indexOf(productCode) !== -1) isMatch = true;
            if (filename && fname.indexOf(filename) !== -1) isMatch = true;
            if (productName && fname.indexOf(productName) !== -1) isMatch = true;
            if (fileIdToDelete && fid === fileIdToDelete) isMatch = true;
            if (imageUrl && imageUrl.indexOf(fid) !== -1) isMatch = true;

            if (isMatch) {
              f.setTrashed(true);
              trashedCount++;
              deletedFileIds.push(fid);
            }
          }
        }

        // [ขั้นตอนที่ 3] ค้นหาไฟล์ทั่วทั้ง Drive ตามรหัสพัสดุ (กรณีไฟล์กระจายอยู่นอกหมวดหมู่)
        if (trashedCount === 0 && productCode) {
          try {
            var searchFiles = DriveApp.searchFiles("title contains '" + productCode.replace(/'/g, "\\\\'") + "' and trashed = false");
            while (searchFiles.hasNext()) {
              var sf = searchFiles.next();
              sf.setTrashed(true);
              trashedCount++;
              deletedFileIds.push(sf.getId());
            }
          } catch (e) {}
        }
      }

      if (trashedCount > 0) {
        return ContentService.createTextOutput(JSON.stringify({
          status: "success",
          deletedCount: trashedCount,
          fileIds: deletedFileIds,
          message: "ลบไฟล์รูปภาพออกจาก Google Drive (" + trashedCount + " ไฟล์) สำเร็จ!"
        })).setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService.createTextOutput(JSON.stringify({
          status: "info",
          message: "ไม่พบไฟล์รูปภาพพัสดุใน Google Drive หรือไฟล์ถูกลบออกเรียบร้อยแล้ว"
        })).setMimeType(ContentService.MimeType.JSON);
      }
    }

    // =========================================================================
    // 🟢 2. ACTION: UPLOAD MATERIAL IMAGE TO GOOGLE DRIVE
    // =========================================================================
    var base64Data = data.base64 || "";
    var commaIndex = base64Data.indexOf(',');
    if (commaIndex !== -1) {
      base64Data = base64Data.substring(commaIndex + 1);
    }
    var decoded = Utilities.base64Decode(base64Data);

    // สร้างชื่อไฟล์ที่ระบุรหัสและชื่อพัสดุ เพื่อให้ค้นหาและสั่งลบได้อย่างแม่นยำ
    var cleanCode = (data.productCode || "").trim();
    var cleanName = (data.productName || "").trim();
    var origFilename = (data.filename || "image.jpg").trim();
    var formattedFilename = origFilename;
    if (cleanCode) {
      formattedFilename = "[" + cleanCode + "] " + (cleanName ? cleanName + "_" : "") + origFilename;
    }

    var blob = Utilities.newBlob(decoded, data.mimeType || 'image/jpeg', formattedFilename);

    var folder = null;
    var targetId = (data.folderId || "").trim();

    var match = targetId.match(/\\/folders\\/([a-zA-Z0-9_-]+)/) || targetId.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      targetId = match[1];
    }

    if (targetId && targetId.length >= 20) {
      try {
        folder = DriveApp.getFolderById(targetId);
      } catch (err) {
        folder = null;
      }
    }

    var mainFolderId = "";
    if (data.folderUrl) {
      var mainMatch = data.folderUrl.match(/\\/folders\\/([a-zA-Z0-9_-]+)/) || data.folderUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (mainMatch && mainMatch[1]) mainFolderId = mainMatch[1];
    }

    var parentFolder = null;
    if (mainFolderId && mainFolderId.length >= 20) {
      try {
        parentFolder = DriveApp.getFolderById(mainFolderId);
      } catch (err) {}
    }
    if (!parentFolder) {
      parentFolder = DriveApp.getRootFolder();
    }

    // สร้างหรือเลือกโฟลเดอร์หมวดหมู่ย่อย (Category Subfolder)
    if (!folder && data.categoryName && data.categoryName.trim() !== '') {
      var catName = data.categoryName.trim();
      var subFolders = parentFolder.getFoldersByName(catName);
      if (subFolders.hasNext()) {
        folder = subFolders.next();
      } else {
        folder = parentFolder.createFolder(catName);
      }
    }

    if (!folder) {
      folder = parentFolder;
    }

    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    var fileId = file.getId();
    var directUrl = "https://lh3.googleusercontent.com/d/" + fileId;

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      fileId: fileId,
      url: directUrl,
      driveUrl: file.getUrl(),
      destinationFolder: folder.getName(),
      destinationFolderId: folder.getId()
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("Google Drive Store Management API Active!");
}
`;

/**
 * Upload image file to Google Drive via Google Apps Script Web App
 */
export const uploadImageToGoogleDrive = async (
  options: GoogleDriveUploadOptions
): Promise<GoogleDriveUploadResult> => {
  const { file, base64Data, filename, mimeType = 'image/jpeg', categoryName, folderId, folderUrl, scriptUrl, productCode, productName } = options;

  if (!scriptUrl || !scriptUrl.trim()) {
    return {
      success: false,
      message: 'ยังไม่ได้ระบุ Google Apps Script Web App URL สำหรับสิทธิ์ส่งไฟล์ไปเก็บใน Google Drive'
    };
  }

  try {
    let finalBase64 = base64Data || '';
    if (file && !finalBase64) {
      finalBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    // Extract target folder ID
    let targetFolderId = folderId || '';
    if (!targetFolderId && folderUrl) {
      const match = folderUrl.match(/\/folders\/([a-zA-Z0-9_-]+)/) || folderUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        targetFolderId = match[1];
      } else if (/^[a-zA-Z0-9_-]{25,50}$/.test(folderUrl.trim())) {
        targetFolderId = folderUrl.trim();
      }
    }

    const payload = {
      filename,
      mimeType: file?.type || mimeType,
      base64: finalBase64,
      categoryName: categoryName || '',
      folderId: targetFolderId,
      folderUrl: folderUrl,
      productCode: productCode || '',
      productName: productName || ''
    };

    const response = await fetch(scriptUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (result.status === 'success' || result.fileId || result.url) {
      const fileId = result.fileId || '';
      const directUrl = result.url || `https://lh3.googleusercontent.com/d/${fileId}`;
      return {
        success: true,
        fileId,
        url: directUrl,
        driveUrl: result.driveUrl || (fileId ? `https://drive.google.com/file/d/${fileId}/view` : undefined),
        destinationFolder: result.destinationFolder || '',
        destinationFolderId: result.destinationFolderId || '',
        message: 'อัปโหลดรูปภาพไปยัง Google Drive เรียบร้อยแล้ว!'
      };
    } else {
      return {
        success: false,
        message: result.message || result.error || 'Google Apps Script ตอบกลับด้วยข้อผิดพลาด'
      };
    }
  } catch (err: any) {
    console.error('Google Drive Upload Error:', err);
    return {
      success: false,
      message: 'ไม่สามารถส่งไฟล์ไปที่ Google Apps Script Web App ได้: ' + (err.message || String(err))
    };
  }
};

export interface GoogleDriveDeleteOptions {
  fileId?: string;
  imageUrl?: string;
  categoryName?: string;
  folderId?: string;
  productCode?: string;
  productName?: string;
  filename?: string;
  folderUrl?: string;
  scriptUrl?: string;
}

/**
 * Delete image file from Google Drive via Google Apps Script Web App
 */
export const deleteImageFromGoogleDrive = async (
  options: GoogleDriveDeleteOptions
): Promise<{ success: boolean; message: string }> => {
  const { fileId, imageUrl, categoryName, folderId, productCode, productName, filename, folderUrl, scriptUrl } = options;

  if (!scriptUrl || !scriptUrl.trim()) {
    return {
      success: false,
      message: 'ยังไม่ได้ระบุ Google Apps Script Web App URL ในเมนูตั้งค่า'
    };
  }

  if (!fileId && !imageUrl && !productCode && !filename) {
    return {
      success: false,
      message: 'ไม่มีข้อมูลรหัสไฟล์, URL หรือรหัสพัสดุสำหรับลบ'
    };
  }

  // If imageUrl is local base64 or external placeholder, no need to call Apps Script unless productCode is given
  if (imageUrl && !imageUrl.includes('googleusercontent.com') && !imageUrl.includes('drive.google.com') && !productCode) {
    return {
      success: true,
      message: 'รูปภาพไม่อยู่บน Google Drive (ใช้รูปภาพท้องถิ่นหรือลิงก์ภายนอก)'
    };
  }

  try {
    const payload = {
      action: 'delete',
      fileId: fileId || '',
      imageUrl: imageUrl || '',
      categoryName: categoryName || '',
      folderId: folderId || '',
      productCode: productCode || '',
      productName: productName || '',
      filename: filename || '',
      folderUrl: folderUrl || ''
    };

    const response = await fetch(scriptUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (result.status === 'success') {
      return {
        success: true,
        message: result.message || 'ลบรูปภาพใน Google Drive เรียบร้อยแล้ว'
      };
    } else {
      return {
        success: false,
        message: result.message || 'ไม่พบรูปภาพที่จะลบใน Google Drive'
      };
    }
  } catch (err: any) {
    console.error('Google Drive Delete Error:', err);
    return {
      success: false,
      message: 'ไม่สามารถติดต่อ Google Apps Script เพื่อสั่งลบไฟล์ได้: ' + (err.message || String(err))
    };
  }
};
