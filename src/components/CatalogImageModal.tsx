/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  X, 
  UploadCloud, 
  Image as ImageIcon, 
  Link as LinkIcon, 
  Trash2, 
  Check, 
  RefreshCw, 
  Camera, 
  Sparkles,
  AlertCircle,
  Eye
} from 'lucide-react';
import { Product, Category } from '../types';
import { uploadImageToGoogleDrive } from '../utils/googleDriveUpload';
import { getGoogleDriveSettings } from '../utils/firebase';

interface CatalogImageModalProps {
  product: Product | null;
  categoriesData?: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSaveImage: (productCode: string, newImageUrl: string | undefined) => Promise<void> | void;
}

export const CatalogImageModal: React.FC<CatalogImageModalProps> = ({
  product,
  categoriesData = [],
  isOpen,
  onClose,
  onSaveImage
}) => {
  if (!isOpen || !product) return null;

  const [currentTab, setCurrentTab] = useState<'UPLOAD' | 'URL'>('UPLOAD');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(product.imageUrl || '');
  const [inputUrl, setInputUrl] = useState<string>(product.imageUrl || '');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isRemoving, setIsRemoving] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper to convert Google Drive share links to direct display URLs
  const convertGoogleDriveLink = (url: string): string => {
    if (!url) return '';
    const fileIdMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (fileIdMatch && fileIdMatch[1]) {
      return `https://lh3.googleusercontent.com/d/${fileIdMatch[1]}`;
    }
    return url;
  };

  const handleFileSelection = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกเฉพาะไฟล์รูปภาพ (JPG, PNG, WEBP, GIF)');
      return;
    }

    // Limit size to max 10MB
    if (file.size > 10 * 1024 * 1024) {
      alert('ไฟล์รูปภาพมีขนาดใหญ่เกิน 10MB กรุณาเลือกไฟล์ที่เล็กลง');
      return;
    }

    setSelectedFile(file);
    setIsRemoving(false);

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setPreviewUrl(e.target.result as string);
        setUploadStatus(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleUrlApply = () => {
    if (!inputUrl.trim()) {
      setPreviewUrl('');
      setIsRemoving(true);
      return;
    }
    const converted = convertGoogleDriveLink(inputUrl.trim());
    setPreviewUrl(converted);
    setSelectedFile(null);
    setIsRemoving(false);
    setUploadStatus(null);
  };

  const handleRemovePhoto = () => {
    setPreviewUrl('');
    setInputUrl('');
    setSelectedFile(null);
    setIsRemoving(true);
    setUploadStatus('เตรียมลบรูปภาพพัสดุออก');
  };

  const handleResetToOriginal = () => {
    setPreviewUrl(product.imageUrl || '');
    setInputUrl(product.imageUrl || '');
    setSelectedFile(null);
    setIsRemoving(false);
    setUploadStatus(null);
  };

  const handleSave = async () => {
    setIsUploading(true);
    setUploadStatus('กำลังดำเนินการบันทึกรูปภาพ...');

    try {
      if (isRemoving) {
        await onSaveImage(product.code, undefined);
        setIsUploading(false);
        onClose();
        return;
      }

      // If a new local file was selected, attempt Google Drive upload or use base64
      if (selectedFile) {
        setUploadStatus(`กำลังเตรียมอัปโหลดภาพสำหรับหมวดหมู่ "${product.category}"...`);
        const catObj = categoriesData.find(c => c.name === product.category);
        const driveSettings = await getGoogleDriveSettings();

        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = reader.result as string;

          if (driveSettings?.scriptUrl) {
            try {
              setUploadStatus('กำลังส่งภาพขึ้น Google Drive...');
              const driveResult = await uploadImageToGoogleDrive({
                file: selectedFile,
                base64Data: base64,
                filename: selectedFile.name,
                categoryName: product.category,
                folderId: catObj?.folderId,
                folderUrl: driveSettings.url,
                scriptUrl: driveSettings.scriptUrl,
                productCode: product.code,
                productName: product.name
              });

              if (driveResult.success && driveResult.url) {
                await onSaveImage(product.code, driveResult.url);
              } else {
                await onSaveImage(product.code, base64);
              }
            } catch (err) {
              console.warn('Drive upload error, saving base64:', err);
              await onSaveImage(product.code, base64);
            }
          } else {
            // Save base64 directly
            await onSaveImage(product.code, base64);
          }

          setIsUploading(false);
          onClose();
        };
        reader.readAsDataURL(selectedFile);
        return;
      }

      // If URL mode or previewUrl was set via link
      if (previewUrl && previewUrl !== product.imageUrl) {
        await onSaveImage(product.code, previewUrl);
      }

      setIsUploading(false);
      onClose();
    } catch (err: any) {
      console.error('Error saving image:', err);
      setIsUploading(false);
      setUploadStatus(`เกิดข้อผิดพลาด: ${err.message || 'ไม่สามารถบันทึกรูปภาพได้'}`);
    }
  };

  const hasChanges = (isRemoving && !!product.imageUrl) || (previewUrl !== (product.imageUrl || '')) || !!selectedFile;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <Camera className="h-5 w-5 text-indigo-100" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>จัดการรูปภาพพัสดุอุปกรณ์</span>
              </h3>
              <p className="text-xs text-indigo-100/90 font-mono">
                {product.code} • {product.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Method Selection Tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setCurrentTab('UPLOAD')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                currentTab === 'UPLOAD'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UploadCloud className="h-4 w-4" />
              <span>เลือกไฟล์ / ถ่ายรูป</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab('URL')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                currentTab === 'URL'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LinkIcon className="h-4 w-4" />
              <span>ใส่ลิงก์รูป / Google Drive</span>
            </button>
          </div>

          {/* Tab 1: File Upload / Drag & Drop */}
          {currentTab === 'UPLOAD' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelection(e.target.files[0]);
                  }
                }}
              />
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/50 scale-[0.99]'
                    : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-indigo-50/20'
                }`}
              >
                <div className="mx-auto w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-2 shadow-xs">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-xs font-bold text-slate-800 mb-1">
                  คลิกเพื่อเลือกไฟล์รูปภาพ หรือลากไฟล์มาวางที่นี่
                </p>
                <p className="text-[11px] text-slate-500">
                  รองรับ JPG, PNG, WEBP, GIF (สูงสุด 10MB)
                </p>
                {selectedFile && (
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-800 text-[11px] font-semibold rounded-full">
                    <Check className="h-3.5 w-3.5" />
                    <span>เลือกไฟล์: {selectedFile.name}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: URL Input */}
          {currentTab === 'URL' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                URL ลิงก์รูปภาพภายนอก หรือ Google Drive Share Link
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://... หรือ https://drive.google.com/file/d/..."
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={handleUrlApply}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer transition-all"
                >
                  ดูตัวอย่าง
                </button>
              </div>
              <p className="text-[10px] text-slate-500">
                * หากใช้ลิงก์จาก Google Drive ระบบจะแปลงเป็น Direct Image Preview ให้อัตโนมัติ
              </p>
            </div>
          )}

          {/* Image Preview Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>ภาพตัวอย่าง (Preview)</span>
              {product.imageUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer transition-colors text-[11px]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>ลบรูปภาพนี้ออก</span>
                </button>
              )}
            </div>

            <div className="relative w-full aspect-16/9 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center shadow-inner">
              {previewUrl && !isRemoving ? (
                <img
                  src={previewUrl}
                  alt={product.name}
                  className="w-full h-full object-contain bg-slate-900/5"
                  onError={() => {
                    setUploadStatus('⚠️ ไม่สามารถโหลดรูปภาพจากลิงก์ที่ระบุได้ กรุณาตรวจสอบ URL');
                  }}
                />
              ) : isRemoving ? (
                <div className="text-center p-4">
                  <Trash2 className="h-8 w-8 text-rose-400 mx-auto mb-1 stroke-1" />
                  <p className="text-xs font-bold text-rose-600">ตั้งค่าเป็น: ไม่มีรูปภาพ</p>
                  <p className="text-[10px] text-slate-400">รูปภาพเดิมจะถูกลบเมื่อกดบันทึก</p>
                </div>
              ) : (
                <div className="text-center p-4 text-slate-400">
                  <ImageIcon className="h-8 w-8 mx-auto mb-1 stroke-1 text-slate-300" />
                  <p className="text-xs font-semibold">ยังไม่มีรูปภาพสำหรับพัสดุนี้</p>
                  <p className="text-[10px] text-slate-400">อัปโหลดไฟล์หรือใส่ลิงก์ด้านบนเพื่อเพิ่มรูป</p>
                </div>
              )}

              {/* Status overlay badge */}
              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                {hasChanges && (
                  <span className="px-2 py-0.5 bg-amber-500 text-white text-[9px] font-bold rounded-md shadow-xs flex items-center gap-1">
                    <Sparkles className="h-2.5 w-2.5" /> มีการแก้ไข
                  </span>
                )}
                {product.imageUrl && (
                  <button
                    type="button"
                    onClick={handleResetToOriginal}
                    className="px-2 py-0.5 bg-slate-800/80 hover:bg-slate-900 text-white text-[9px] font-bold rounded-md shadow-xs flex items-center gap-1 cursor-pointer"
                    title="คืนค่าเป็นรูปเดิม"
                  >
                    <RefreshCw className="h-2.5 w-2.5" /> คืนค่าเดิม
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Upload Status Message */}
          {uploadStatus && (
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-800 flex items-start gap-2 animate-fade-in">
              <AlertCircle className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>{uploadStatus}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl cursor-pointer transition-colors"
          >
            ยกเลิก
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isUploading || !hasChanges}
            className={`px-5 py-2 text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all ${
              isUploading || !hasChanges
                ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer active:scale-98'
            }`}
          >
            {isUploading ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>กำลังบันทึก...</span>
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>บันทึกรูปภาพ</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
