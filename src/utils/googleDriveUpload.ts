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
 * Google Apps Script Web App for uploading and deleting images directly on Google Drive
 * วิธีใช้งาน:
 * 1. เปิด https://script.google.com แล้วสร้างโครงการใหม่ (New project)
 * 2. ลบโค้ดเดิมออกทั้งหมด แล้ววางโค้ดนี้ลงในหน้าต่าง Code.gs
 * 3. กดปุ่ม "การทำให้ใช้งานได้" (Deploy) -> "การทำให้ใช้งานได้ใหม่" (New deployment)
 * 4. เลือกประเภท (Select type): "เว็บแอป" (Web app)
 * 5. ตั้งค่า "ผู้มีสิทธิ์เข้าถึง" (Who has access): เลือก "ทุกคน" (Anyone)
 * 6. กด "การทำให้ใช้งานได้" (Deploy) แล้วอนุมัติสิทธิ์ (Grant access)
 * 7. คัดลอก "URL ของเว็บแอป" (Web App URL) นำมาระบุในระบบบริหารจัดการสโตร์หอพัก
 */

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // 🔴 จัดการการลบไฟล์รูปภาพออกจาก Google Drive (รวมถึงไฟล์ในโฟลเดอร์หมวดหมู่)
    if (data.action === 'delete') {
      var fileIdToDelete = (data.fileId || "").trim();
      var imageUrl = (data.imageUrl || "").trim();
      var categoryName = (data.categoryName || "").trim();
      var targetFolderId = (data.folderId || "").trim();
      var productCode = (data.productCode || "").trim();
      var productName = (data.productName || "").trim();
      var filename = (data.filename || "").trim();

      // 1. สกัด File ID จาก imageUrl หากไม่ได้ระบุ fileId มาโดยตรง
      if (!fileIdToDelete && imageUrl) {
        var idMatch = imageUrl.match(new RegExp('/d/([a-zA-Z0-9_-]+)')) ||
                      imageUrl.match(new RegExp('[?&]id=([a-zA-Z0-9_-]+)')) ||
                      imageUrl.match(new RegExp('/file/d/([a-zA-Z0-9_-]+)')) ||
                      imageUrl.match(new RegExp('googleusercontent\\\\.com/d/([a-zA-Z0-9_-]+)')) ||
                      imageUrl.match(new RegExp('drive\\\\.google\\\\.com/uc\\\\?.*id=([a-zA-Z0-9_-]+)'));
        if (idMatch && idMatch[1]) {
          fileIdToDelete = idMatch[1];
        }
      }

      var trashedCount = 0;
      var deletedFileIds = [];

      // 2. หากมี File ID ให้ลองลบโดยตรงด้วย DriveApp.getFileById
      if (fileIdToDelete && fileIdToDelete.length >= 20) {
        try {
          var fileToDelete = DriveApp.getFileById(fileIdToDelete);
          fileToDelete.setTrashed(true);
          trashedCount++;
          deletedFileIds.push(fileIdToDelete);
        } catch (err) {
          // หากลบด้วย File ID ไม่ได้ ให้ข้ามไปค้นหาในโฟลเดอร์หมวดหมู่ต่อไป
        }
      }

      // 3. ค้นหาไฟล์ในโฟลเดอร์หมวดหมู่ (Category Folder) หรือโฟลเดอร์ย่อยใน Google Drive
      if (trashedCount === 0) {
        var categoryFolder = null;

        // สกัด folderId จาก targetFolderId หากผู้ใช้ใส่เป็น URL มา
        if (targetFolderId) {
          var matchF = targetFolderId.match(new RegExp('/folders/([a-zA-Z0-9_-]+)')) || targetFolderId.match(new RegExp('[?&]id=([a-zA-Z0-9_-]+)'));
          if (matchF && matchF[1]) targetFolderId = matchF[1];
        }

        // ลองหาโฟลเดอร์ตาม ID
        if (targetFolderId && targetFolderId.length >= 20) {
          try {
            categoryFolder = DriveApp.getFolderById(targetFolderId);
          } catch (e) {}
        }

        // ถ้าหาตาม ID ไม่เจอ ลองหาโฟลเดอร์ตามชื่อหมวดหมู่ (categoryName)
        if (!categoryFolder && categoryName) {
          var parentFolder = DriveApp.getRootFolder();
          if (data.folderUrl) {
            var mainMatch = data.folderUrl.match(new RegExp('/folders/([a-zA-Z0-9_-]+)')) || data.folderUrl.match(new RegExp('[?&]id=([a-zA-Z0-9_-]+)'));
            if (mainMatch && mainMatch[1]) {
              try { parentFolder = DriveApp.getFolderById(mainMatch[1]); } catch(e){}
            }
          }
          var subFolders = parentFolder.getFoldersByName(categoryName);
          if (subFolders.hasNext()) {
            categoryFolder = subFolders.next();
          }
        }

        // ค้นหาไฟล์รูปภาพภายในโฟลเดอร์หมวดหมู่
        if (categoryFolder) {
          var files = categoryFolder.getFiles();
          while (files.hasNext()) {
            var f = files.next();
            var fname = f.getName();
            var fid = f.getId();
            
            var isMatch = false;
            if (filename && fname.indexOf(filename) !== -1) isMatch = true;
            if (productCode && fname.indexOf(productCode) !== -1) isMatch = true;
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

        // ค้นหาไฟล์ทั่วทั้ง Drive ตามรหัสพัสดุหรือชื่อไฟล์ หากในหมวดหมู่ยังไม่เจอ
        if (trashedCount === 0 && (productCode || filename)) {
          var searchTerm = productCode || filename;
          var searchFiles = DriveApp.searchFiles("title contains '" + searchTerm.replace(/'/g, "\\\\'") + "' and trashed = false");
          while (searchFiles.hasNext()) {
            var sf = searchFiles.next();
            sf.setTrashed(true);
            trashedCount++;
            deletedFileIds.push(sf.getId());
          }
        }
      }

      if (trashedCount > 0) {
        return ContentService.createTextOutput(JSON.stringify({
          status: "success",
          deletedCount: trashedCount,
          fileIds: deletedFileIds,
          message: "ย้ายไฟล์รูปภาพออกจาก Google Drive (" + trashedCount + " ไฟล์) เรียบร้อยแล้ว"
        })).setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService.createTextOutput(JSON.stringify({
          status: "info",
          message: "ไม่พบไฟล์รูปภาพที่จะลบใน Google Drive หรือไฟล์ถูกลบไปแล้ว"
        })).setMimeType(ContentService.MimeType.JSON);
      }
    }

    var base64Data = data.base64 || "";
    var commaIndex = base64Data.indexOf(',');
    if (commaIndex !== -1) {
      base64Data = base64Data.substring(commaIndex + 1);
    }
    var decoded = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decoded, data.mimeType || 'image/jpeg', data.filename || 'image.jpg');
    
    var folder = null;
    var targetId = (data.folderId || "").trim();
    
    // Extract ID if URL is passed
    var match = targetId.match(new RegExp('/folders/([a-zA-Z0-9_-]+)')) || targetId.match(new RegExp('[?&]id=([a-zA-Z0-9_-]+)'));
    if (match && match[1]) {
      targetId = match[1];
    }
    
    // Try category folderId if valid Drive ID
    if (targetId && targetId.length >= 20) {
      try {
        folder = DriveApp.getFolderById(targetId);
      } catch (err) {
        folder = null;
      }
    }
    
    // Parent folder resolution
    var mainFolderId = "";
    if (data.folderUrl) {
      var mainMatch = data.folderUrl.match(new RegExp('/folders/([a-zA-Z0-9_-]+)')) || data.folderUrl.match(new RegExp('[?&]id=([a-zA-Z0-9_-]+)'));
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
    
    // If no specific category folder, find/create subfolder named by categoryName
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
  return ContentService.createTextOutput("Google Drive Upload API Active!");
}
`;

/**
 * Upload image file to Google Drive via Google Apps Script Web App
 */
export const uploadImageToGoogleDrive = async (
  options: GoogleDriveUploadOptions
): Promise<GoogleDriveUploadResult> => {
  const { file, base64Data, filename, mimeType = 'image/jpeg', categoryName, folderId, folderUrl, scriptUrl } = options;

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
      folderUrl: folderUrl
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
