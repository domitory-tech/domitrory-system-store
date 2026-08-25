/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Download, UploadCloud, Search, Check, AlertCircle, FileText, Image as ImageIcon, Folder, ExternalLink, Link2, CheckCircle2, Info } from 'lucide-react';
import { Product, User, Category } from '../types';
import { uploadImageToGoogleDrive } from '../utils/googleDriveUpload';
import { getGoogleDriveSettings } from '../utils/firebase';

interface IntakeProps {
  products: Product[];
  categories: string[];
  categoriesData?: Category[];
  currentUser: User;
  onAddTransaction: (data: {
    code: string;
    name: string;
    category: string;
    quantity: number;
    minStock: number;
    unit: string;
    imageBase64?: string;
    imageName?: string;
    note?: string;
    building?: string;
    location?: string;
  }) => void;
  onUpdateProduct?: (product: Product) => void;
  selectedProductCode: string;
  clearSelectedProductCode: () => void;
}

export default function Intake({ products, categories, categoriesData = [], currentUser, onAddTransaction, onUpdateProduct, selectedProductCode, clearSelectedProductCode }: IntakeProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState<number | ''>('');
  const [minStock, setMinStock] = useState<number | ''>(5);
  const [unit, setUnit] = useState('ชิ้น');
  const [note, setNote] = useState('');
  const [building, setBuilding] = useState('');
  const [location, setLocation] = useState('');
  
  // Image states and upload status
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [isDragOver, setIsDragOver] = useState(false);

  // Helper converting Google Drive file link or ID to direct thumbnail preview URL
  const convertGoogleDriveLink = (url: string): string => {
    if (!url) return '';
    const trimmed = url.trim();
    const fileIdMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (fileIdMatch && fileIdMatch[1]) {
      return `https://lh3.googleusercontent.com/d/${fileIdMatch[1]}`;
    }
    // If user passed a bare file ID string (length around 25-50 alphanumeric)
    if (/^[a-zA-Z0-9_-]{25,50}$/.test(trimmed)) {
      return `https://lh3.googleusercontent.com/d/${trimmed}`;
    }
    return trimmed;
  };

  // Upload progress & status states
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<{
    type: 'uploading' | 'success' | 'error';
    text: string;
    categoryName?: string;
    folderId?: string;
    folderName?: string;
    driveUrl?: string;
  } | null>(null);

  const [isExisting, setIsExisting] = useState(false);
  const [existingProduct, setExistingProduct] = useState<Product | null>(null);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ตั้งรหัสตามช็อตคัทจากหน้าอื่น (หากถูกเลือกมา)
  useEffect(() => {
    if (selectedProductCode) {
      setCode(selectedProductCode);
      handleProductLookup(selectedProductCode);
      clearSelectedProductCode();
    }
  }, [selectedProductCode]);

  // ค้นหาสินค้าอัตโนมัติเมื่อรหัสสินค้าเปลี่ยน
  const handleCodeChange = (val: string) => {
    setCode(val);
    handleProductLookup(val);
  };

  const handleProductLookup = (productCode: string) => {
    const cleanedCode = productCode.trim().toUpperCase();
    const found = products.find(p => p.code.toUpperCase() === cleanedCode);

    if (found) {
      setIsExisting(true);
      setExistingProduct(found);
      setName(found.name);
      setCategory(found.category);
      setMinStock(found.minStock);
      setUnit(found.unit);
      setBuilding(found.building || '');
      setLocation(found.location || '');
      setImagePreview(found.imageUrl || null);
      setUploadStatusMsg(null);
    } else {
      setIsExisting(false);
      setExistingProduct(null);
      setName('');
      setCategory(categories[0] || '');
      setMinStock(5);
      setUnit('ชิ้น');
      setBuilding('');
      setLocation('');
      setImagePreview(null);
      setImageFile(null);
      setImageBase64(null);
      setUploadStatusMsg(null);
    }
  };

  // Handle category change and auto re-upload image if imageFile exists
  const handleCategoryChange = (newCategory: string) => {
    setCategory(newCategory);
    if (imageFile) {
      handleFileChange(imageFile, newCategory);
    }
  };

  // จัดการอัปโหลดไฟล์ภาพไปยัง Google Drive
  const handleFileChange = async (file: File, overrideCategory?: string) => {
    const currentCategory = overrideCategory !== undefined ? overrideCategory : category;
    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกเฉพาะไฟล์รูปภาพเท่านั้น (.jpg, .png, .jpeg)');
      return;
    }

    setImageFile(file);
    setIsUploadingImage(true);
    setUploadProgress(20);

    const selectedCatObj = categoriesData.find(c => c.name === currentCategory);
    const targetFolderId = selectedCatObj?.folderId;

    // Fetch Google Drive Settings from Firestore
    const driveSettings = await getGoogleDriveSettings();
    const folderUrl = driveSettings.url;
    const scriptUrl = driveSettings.scriptUrl;

    setUploadStatusMsg({
      type: 'uploading',
      text: scriptUrl
        ? `กำลังส่งไฟล์ "${file.name}" อัปโหลดไปที่ Google Drive (หมวดหมู่: ${currentCategory || 'ยังไม่ได้เลือก'})...`
        : `กำลังประมวลผลไฟล์ภาพ "${file.name}"...`,
      categoryName: currentCategory,
      folderId: targetFolderId,
      folderName: selectedCatObj?.name || currentCategory
    });

    const reader = new FileReader();

    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      setImageBase64(base64);
      setUploadProgress(60);

      // Attempt Google Drive upload if scriptUrl is available
      if (scriptUrl) {
        try {
          const driveResult = await uploadImageToGoogleDrive({
            file,
            base64Data: base64,
            filename: file.name,
            categoryName: currentCategory,
            folderId: targetFolderId,
            folderUrl: folderUrl,
            scriptUrl: scriptUrl,
            productCode: code,
            productName: name
          });

          setUploadProgress(100);
          setIsUploadingImage(false);

          if (driveResult.success && driveResult.url) {
            setImagePreview(driveResult.url);
            setImageBase64(driveResult.url);
            setUploadStatusMsg({
              type: 'success',
              text: `ส่งไฟล์ "${file.name}" ไปวางใน Google Drive สำเร็จ!`,
              categoryName: currentCategory,
              folderId: driveResult.destinationFolderId || targetFolderId,
              folderName: driveResult.destinationFolder || currentCategory,
              driveUrl: driveResult.driveUrl || driveResult.url
            });
          } else {
            setUploadStatusMsg({
              type: 'error',
              text: `ไม่สามารถอัปโหลดลง Google Drive ได้ (${driveResult.message}) - บันทึกภาพลงฐานข้อมูลชั่วคราว`,
              categoryName: currentCategory,
              folderId: targetFolderId
            });
          }
        } catch (err: any) {
          setUploadProgress(100);
          setIsUploadingImage(false);
          setUploadStatusMsg({
            type: 'error',
            text: `เกิดข้อผิดพลาดในการอัปโหลดไป Google Drive: ${err.message || String(err)} - ใช้รูปภาพแบบโลคัล`,
            categoryName: currentCategory,
            folderId: targetFolderId
          });
        }
      } else {
        setUploadProgress(100);
        setIsUploadingImage(false);
        setUploadStatusMsg({
          type: 'success',
          text: `ประมวลผลรูปภาพพัสดุ "${file.name}" เรียบร้อยแล้ว!`,
          categoryName: currentCategory,
          folderId: targetFolderId
        });
      }
    };

    reader.readAsDataURL(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const canEditThreshold = currentUser.role === 'Admin' || currentUser.role === 'Staff';

  // Function to save only metadata / minStock threshold without adding intake quantity
  const handleSaveMetadataOnly = (e?: React.MouseEvent | React.FormEvent) => {
    if (e) e.preventDefault();
    if (!code.trim()) {
      setAlertMsg({ type: 'error', text: 'กรุณากรอกหรือระบุรหัสพัสดุ' });
      return;
    }
    if (!canEditThreshold) {
      setAlertMsg({ type: 'error', text: 'เฉพาะผู้ดูแลระบบ (Admin) หรือเจ้าหน้าที่ (Staff) เท่านั้นที่มีสิทธิ์แก้ไขจุดแจ้งเตือนพัสดุขั้นต่ำ' });
      return;
    }

    const finalMinStock = Number(minStock !== '' ? minStock : 0);
    const currentProd = existingProduct || products.find(p => p.code === code.trim().toUpperCase());

    if (onUpdateProduct && currentProd) {
      const updated: Product = {
        ...currentProd,
        name: name.trim() || currentProd.name,
        category: category || currentProd.category,
        minStock: finalMinStock,
        unit: unit.trim() || currentProd.unit,
        building: building.trim() || undefined,
        location: location.trim() || undefined,
        imageUrl: imageBase64 || currentProd.imageUrl,
        updatedAt: new Date().toISOString()
      };
      onUpdateProduct(updated);
    } else {
      onAddTransaction({
        code: code.trim().toUpperCase(),
        name: name.trim() || (currentProd ? currentProd.name : ''),
        category: category || (currentProd ? currentProd.category : categories[0] || 'ทั่วไป'),
        quantity: 0,
        minStock: finalMinStock,
        unit: unit.trim() || (currentProd ? currentProd.unit : 'ชิ้น'),
        imageBase64: imageBase64 || currentProd?.imageUrl,
        imageName: imageFile?.name || undefined,
        note: note.trim() || 'อัปเดตจุดแจ้งเตือนพัสดุขั้นต่ำ',
        building: building.trim() || undefined,
        location: location.trim() || undefined
      });
    }

    setAlertMsg({
      type: 'success',
      text: `✅ ปรับปรุงจุดแจ้งเตือนพัสดุขั้นต่ำของ ${name || code} เป็น ${finalMinStock} ${unit} เรียบร้อยแล้ว (ไม่เพิ่มยอดสต็อก)`
    });

    setTimeout(() => {
      setAlertMsg(null);
    }, 5000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    
    // If quantity is empty or 0 and user is Admin/Staff with existing item, save metadata only
    if (!quantity || Number(quantity) <= 0) {
      if (isExisting && canEditThreshold) {
        handleSaveMetadataOnly();
        return;
      }
      setAlertMsg({ type: 'error', text: 'กรุณากรอกจำนวนที่ต้องการนำเข้าให้ถูกต้อง หรือหากต้องการแก้เฉพาะจุดเตือนต้องเป็นสิทธิ์ Admin/Staff' });
      return;
    }

    onAddTransaction({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category: category,
      quantity: Number(quantity),
      minStock: Number(minStock || 0),
      unit: unit.trim(),
      imageBase64: imageBase64 || undefined,
      imageName: imageFile?.name || undefined,
      note: note.trim() || undefined,
      building: building.trim() || undefined,
      location: location.trim() || undefined
    });

    setAlertMsg({
      type: 'success',
      text: `นำเข้าพัสดุสำเร็จ: เพิ่มรายการ ${name || 'อุปกรณ์เดิม'} จำนวน ${quantity} ${unit} (จุดเตือนขั้นต่ำ: ${minStock || 0} ${unit}) เรียบร้อยแล้ว`
    });

    // ล้างค่าฟอร์ม
    setCode('');
    setName('');
    setCategory(categories[0] || '');
    setQuantity('');
    setMinStock(5);
    setUnit('ชิ้น');
    setBuilding('');
    setLocation('');
    setNote('');
    setImageFile(null);
    setImagePreview(null);
    setImageBase64(null);
    setUploadStatusMsg(null);
    setIsUploadingImage(false);
    setUploadProgress(0);
    setIsExisting(false);
    setExistingProduct(null);

    // หายไปใน 5 วินาที
    setTimeout(() => {
      setAlertMsg(null);
    }, 5000);
  };

  const currentTotal = existingProduct ? existingProduct.quantity : 0;
  const newTotal = quantity !== '' ? currentTotal + Number(quantity) : currentTotal;

  return (
    <div id="intake-tab-content" className="max-w-3xl mx-auto space-y-6">
      {/* Alert Alert Banner */}
      {alertMsg && (
        <div id="intake-alert-banner" className={`p-4 rounded-2xl flex items-start gap-3 border ${alertMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="text-sm font-medium">{alertMsg.text}</p>
        </div>
      )}

      {/* Main Intake Form Frame */}
      <div id="intake-form-frame" className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white">
          <h2 className="text-xl font-bold">นำเข้าอุปกรณ์พัสดุ (Stock Intake)</h2>
          <p className="text-xs text-emerald-100 mt-1">กรอกรหัสพัสดุเพื่อเช็กสต็อกเดิม หรือเพิ่มพัสดุรายการใหม่เข้าไปในคลังสโตร์หอพัก</p>
        </div>

        <form id="intake-form" onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Grid Panel 1: Code and Quantity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Product Code */}
            <div>
              <label htmlFor="intake-product-code" className="block text-sm font-semibold text-slate-700 mb-1.5">รหัสอุปกรณ์ / พัสดุ</label>
              <div className="relative">
                <input
                  id="intake-product-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  placeholder="เช่น ST-001 (กดพิมพ์เพื่อค้นหา)"
                  className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-bold uppercase placeholder:font-sans placeholder:font-normal text-sm"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Search className="h-5 w-5" />
                </div>
              </div>
              {isExisting && existingProduct && (
                <span className="text-xs text-emerald-600 font-medium mt-1.5 flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" /> ตรวจพบสินค้าในคลัง (ระบบจะคำนวณยอดทบยอดเดิม)
                </span>
              )}
            </div>

            {/* Quantity */}
            <div>
              <label htmlFor="intake-quantity" className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                <span>จำนวนที่นำเข้า {isExisting ? <span className="text-xs font-normal text-slate-400">(ไม่บังคับ)</span> : <span className="text-rose-500 font-bold">*</span>}</span>
                {isExisting && canEditThreshold && (
                  <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    เว้นว่างได้หากแก้ไขเฉพาะจุดเตือน
                  </span>
                )}
              </label>
              <input
                id="intake-quantity"
                type="number"
                required={!isExisting}
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value !== '' ? Number(e.target.value) : '')}
                placeholder={isExisting ? 'กรอกเพื่อเพิ่มสต็อก (หรือเว้นว่างหากแก้เฉพาะจุดเตือน)' : 'กรอกจำนวนตัวเลข...'}
                className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-semibold"
              />
            </div>
          </div>

          {/* Dynamic Calculation Board */}
          <div id="stock-calc-board" className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col sm:flex-row justify-around items-center gap-4 text-center">
            <div className="space-y-0.5">
              <p className="text-xs text-slate-400 font-medium uppercase">คงเหลือเดิมในคลัง</p>
              <p className="text-lg font-bold text-slate-700">{currentTotal} {unit}</p>
            </div>
            <div className="hidden sm:block h-6 w-[1px] bg-slate-200"></div>
            <div className="space-y-0.5">
              <p className="text-xs text-indigo-500 font-semibold uppercase">จำนวนที่กำลังนำเข้า</p>
              <p className="text-lg font-bold text-indigo-600">+{quantity || 0} {unit}</p>
            </div>
            <div className="hidden sm:block h-6 w-[1px] bg-slate-200"></div>
            <div className="space-y-0.5">
              <p className="text-xs text-emerald-600 font-bold uppercase">คาดการณ์คลังคงใหม่</p>
              <p className="text-xl font-black text-emerald-600">{newTotal} {unit}</p>
            </div>
          </div>

          {/* Expandable form section: For new products or editable items */}
          <div id="dynamic-fields" className="space-y-5 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-1.5 h-3 bg-indigo-600 rounded-full inline-block"></span>
                ข้อมูลจำเพาะอุปกรณ์พัสดุ {isExisting ? '(ดึงข้อมูลอัตโนมัติ)' : '(สินค้าใหม่)'}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Product Name */}
              <div>
                <label htmlFor="intake-product-name" className="block text-sm font-semibold text-slate-700 mb-1.5">ชื่อพัสดุ / อุปกรณ์</label>
                <input
                  id="intake-product-name"
                  type="text"
                  required
                  disabled={isExisting && !canEditThreshold}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="กรอกชื่ออุปกรณ์..."
                  className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm disabled:opacity-75 disabled:text-slate-500"
                />
              </div>

              {/* Category */}
              <div>
                <label htmlFor="intake-category" className="block text-sm font-semibold text-slate-700 mb-1.5">หมวดหมู่อุปกรณ์</label>
                <select
                  id="intake-category"
                  required
                  disabled={isExisting && !canEditThreshold}
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm disabled:opacity-75 disabled:text-slate-500 cursor-pointer"
                >
                  <option value="" disabled>เลือกหมวดหมู่...</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Alert Threshold (Min Stock) */}
              <div className="p-3.5 bg-amber-50/50 border border-amber-200/80 rounded-2xl">
                <div className="flex justify-between items-center mb-1.5">
                  <label htmlFor="intake-min-stock" className="block text-sm font-bold text-amber-950">จุดแจ้งเตือนพัสดุขั้นต่ำ</label>
                </div>
                <input
                  id="intake-min-stock"
                  type="number"
                  required
                  min="0"
                  disabled={isExisting && !canEditThreshold}
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value !== '' ? Number(e.target.value) : '')}
                  placeholder="เตือนเมื่อจำนวนเท่ากับหรือน้อยกว่า..."
                  className={`block w-full px-4 py-3 rounded-xl transition-all text-sm font-bold ${
                    isExisting && !canEditThreshold
                      ? 'bg-slate-100 border border-slate-200 text-slate-500 disabled:opacity-75'
                      : 'bg-white border-2 border-amber-300 text-slate-900 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 shadow-xs'
                  }`}
                />
                <div className="mt-2">
                  <p className="text-[11px] text-slate-500">
                    {isExisting && !canEditThreshold
                      ? '🔒 เฉพาะผู้ดูแลระบบ (Admin) หรือ Staff เท่านั้นที่ได้รับอนุญาตให้แก้ไขเกณฑ์แจ้งเตือน'
                      : '⚡ ระบบจะแสดงสัญญาณเตือนเมื่อจำนวนคงเหลือลดลงถึงหรือต่ำกว่าค่านี้'}
                  </p>
                </div>
              </div>

              {/* Unit Type */}
              <div className="flex flex-col justify-between">
                <div>
                  <label htmlFor="intake-unit" className="block text-sm font-semibold text-slate-700 mb-1.5">หน่วยนับ</label>
                  <input
                    id="intake-unit"
                    type="text"
                    required
                    disabled={isExisting && !canEditThreshold}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="เช่น ชิ้น, ตัว, หลอด, รีม..."
                    className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm disabled:opacity-75 disabled:text-slate-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Building */}
              <div>
                <label htmlFor="intake-building" className="block text-sm font-semibold text-slate-700 mb-1.5">อาคารที่เก็บอุปกรณ์</label>
                <input
                  id="intake-building"
                  type="text"
                  required
                  disabled={isExisting && !canEditThreshold}
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  placeholder="เช่น อาคารอำนวยการ, อาคารพัสดุกลาง, หอพักหญิง 1..."
                  className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm disabled:opacity-75 disabled:text-slate-500"
                />
              </div>

              {/* Location / Spot */}
              <div>
                <label htmlFor="intake-location" className="block text-sm font-semibold text-slate-700 mb-1.5">จุดเก็บอุปกรณ์ (เช่น A1-A20)</label>
                <input
                  id="intake-location"
                  type="text"
                  required
                  disabled={isExisting && !canEditThreshold}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="เช่น A05, B12, ชั้น 1 ตู้ซ้ายมือ..."
                  className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm disabled:opacity-75 disabled:text-slate-500"
                />
              </div>
            </div>

            {/* Image Section: Support Local Upload and Google Drive Link */}
            <div className="space-y-3">
              <p className="block text-sm font-semibold text-slate-700">รูปภาพพัสดุ (อัปโหลดจากเครื่อง หรือ วางลิงก์ Google Drive)</p>
              
              {/* Category Google Drive Folder Link Banner */}
              {(() => {
                const selectedCatObj = categoriesData.find(c => c.name === category);
                if (selectedCatObj && selectedCatObj.folderId) {
                  return (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs">
                      <div className="flex items-center gap-2 text-amber-900 font-medium">
                        <Folder className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>โฟลเดอร์ Google Drive หมวดหมู่ <strong>"{selectedCatObj.name}"</strong>: <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded text-amber-800 font-bold">{selectedCatObj.folderId}</code></span>
                      </div>
                      <a
                        href={`https://drive.google.com/drive/folders/${selectedCatObj.folderId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors shrink-0 shadow-xs text-xs"
                      >
                        <span>เปิด Google Drive โฟลเดอร์</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Informational Guidance Box for Google Drive Uploads */}
              <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-800 flex items-start gap-2">
                <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">คำแนะนำรูปภาพพัสดุ:</p>
                  <p className="text-blue-700">
                    เนื่องจากการส่งไฟล์เข้า Google Drive จากเบราว์เซอร์ ต้องสิทธิ์ล็อกอินบัญชี Google Google Workspace — ท่านสามารถเลือกสลับใช้งานได้ดังนี้:
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-blue-700">
                    <li><strong>วิธีที่ 1 (แนะนำ):</strong> กดปุ่ม "เปิด Google Drive โฟลเดอร์" ด้านบน วางรูปใน Drive แล้วคัดลอกลิงก์มาวางในช่องด้านล่าง</li>
                    <li><strong>วิธีที่ 2:</strong> คลิกเลือกไฟล์ภาพจากคอมพิวเตอร์ของคุณในช่องอัปโหลดด้านล่างได้ทันที</li>
                  </ul>
                </div>
              </div>

              {/* Input for pasting Google Drive image link or ID */}
              {!isExisting && (
                <div>
                  <label htmlFor="intake-image-url" className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Link2 className="h-3.5 w-3.5 text-indigo-600" />
                    หรือ วางลิงก์รูปภาพ / Google Drive File Link หรือ File ID:
                  </label>
                  <input
                    id="intake-image-url"
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setImageUrlInput(val);
                      if (val.trim()) {
                        const directUrl = convertGoogleDriveLink(val.trim());
                        setImagePreview(directUrl);
                        setImageBase64(directUrl);
                      }
                    }}
                    placeholder="เช่น https://drive.google.com/file/d/123456.../view หรือ ID เช่น 123456..."
                    className="block w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                  />
                </div>
              )}

              {/* Drag & Drop File Upload Zone */}
              <div
                id="image-dropzone"
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={isExisting || isUploadingImage ? undefined : triggerFileInput}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${isExisting ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed' : isDragOver ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-300 hover:border-indigo-400 bg-slate-50 hover:bg-slate-100/50'}`}
              >
                <input
                  id="input-file-image"
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => e.target.files && e.target.files[0] && handleFileChange(e.target.files[0])}
                  accept="image/*"
                  disabled={isExisting || isUploadingImage}
                  className="hidden"
                />

                {imagePreview ? (
                  <div className="relative inline-block group">
                    <img
                      src={imagePreview}
                      alt="รูปพรีวิวสินค้า"
                      referrerPolicy="no-referrer"
                      className="max-h-40 rounded-xl mx-auto border border-slate-200 shadow-sm"
                    />
                    {!isExisting && !isUploadingImage && (
                      <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-white text-xs font-semibold">เปลี่ยนรูปภาพ</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <UploadCloud className="h-10 w-10 text-slate-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">อัปโหลดภาพจากเครื่อง: ลากและวางรูปภาพตรงนี้ หรือ <span className="text-indigo-600 underline">คลิกเพื่อเลือกไฟล์</span></p>
                    <p className="text-xs text-slate-400">รองรับไฟล์ภาพ .jpg, .png, .jpeg</p>
                  </div>
                )}
              </div>

              {/* Upload Status & Destination Card */}
              {uploadStatusMsg && (
                <div className={`p-4 rounded-xl border text-xs space-y-2.5 font-sans transition-all ${
                  uploadStatusMsg.type === 'uploading'
                    ? 'bg-indigo-50/90 border-indigo-200 text-indigo-900'
                    : uploadStatusMsg.type === 'success'
                    ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50/90 border-amber-200 text-amber-900'
                }`}>
                  <div className="flex items-center justify-between gap-2 border-b border-black/5 pb-2">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {uploadStatusMsg.type === 'uploading' && <UploadCloud className="h-4 w-4 text-indigo-600 animate-bounce shrink-0" />}
                      {uploadStatusMsg.type === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                      {uploadStatusMsg.type === 'error' && <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />}
                      <span>
                        {uploadStatusMsg.type === 'uploading' && 'กำลังส่งไฟล์ไปยัง Google Drive...'}
                        {uploadStatusMsg.type === 'success' && 'สถานะการอัปโหลด: สำเร็จแล้ว (Google Drive Connected)'}
                        {uploadStatusMsg.type === 'error' && 'สถานะการอัปโหลด: บันทึกรูปแบบโลคัล'}
                      </span>
                    </div>

                    {imageFile && !isUploadingImage && (
                      <button
                        type="button"
                        onClick={() => handleFileChange(imageFile)}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] rounded-lg shadow-2xs transition-all cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <UploadCloud className="h-3 w-3 text-indigo-600" />
                        <span>ส่งไฟล์เข้าโฟลเดอร์หมวดหมู่นี้อีกครั้ง</span>
                      </button>
                    )}
                  </div>

                  <p className="font-medium text-slate-700">{uploadStatusMsg.text}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5 text-[11px]">
                    <div className="p-2.5 bg-white/80 rounded-lg border border-slate-200/60 flex items-center gap-2">
                      <Folder className="h-4 w-4 text-indigo-600 shrink-0" />
                      <div>
                        <span className="text-slate-400 block text-[10px]">หมวดหมู่อุปกรณ์เป้าหมาย:</span>
                        <span className="font-bold text-slate-800">{uploadStatusMsg.categoryName || category || 'ไม่ได้ระบุ'}</span>
                      </div>
                    </div>

                    <div className="p-2.5 bg-white/80 rounded-lg border border-slate-200/60 flex items-center gap-2">
                      <ExternalLink className="h-4 w-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="text-slate-400 block text-[10px]">โฟลเดอร์จุดหมาย Google Drive:</span>
                        <span className="font-bold text-slate-800 truncate block max-w-[180px]">
                          {uploadStatusMsg.folderName || uploadStatusMsg.folderId || 'โฟลเดอร์ Google Drive'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {uploadStatusMsg.driveUrl && (
                    <div className="pt-1 flex justify-end">
                      <a
                        href={uploadStatusMsg.driveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-xs transition-colors cursor-pointer"
                      >
                        <Folder className="h-3.5 w-3.5" />
                        <span>เปิดดูไฟล์ภาพใน Google Drive</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notes/Remarks */}
            <div>
              <label htmlFor="intake-note" className="block text-sm font-semibold text-slate-700 mb-1.5">หมายเหตุการนำเข้า</label>
              <textarea
                id="intake-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="กรอกรายละเอียดเพิ่มเติม เช่น บิลเลขที่จัดซื้อ หรือ แหล่งที่มา..."
                className="block w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm resize-none"
              ></textarea>
            </div>
          </div>

          {/* Form Operator Info Box */}
          <div className="bg-slate-50 p-4 rounded-xl text-xs text-slate-500 flex justify-between items-center border border-slate-100">
            <span className="flex items-center gap-1.5 font-medium"><FileText className="h-4 w-4 text-slate-400" /> วันที่นำเข้า: {new Date().toLocaleDateString('th-TH')}</span>
            <span className="font-semibold">ผู้ทำรายการ: {currentUser.fullName} ({currentUser.role})</span>
          </div>

          {/* Submit Action Buttons */}
          {isExisting && canEditThreshold ? (
            <div className="flex flex-col sm:flex-row gap-3">
              {quantity && Number(quantity) > 0 ? (
                <>
                  <button
                    id="btn-submit-intake"
                    type="submit"
                    className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md shadow-emerald-100 hover:shadow-lg hover:shadow-emerald-200 transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2"
                  >
                    <Check className="h-5 w-5" />
                    <span>บันทึกการนำเข้า (+{quantity} {unit}) และอัปเดตข้อมูล</span>
                  </button>
                  <button
                    id="btn-save-threshold-only"
                    type="button"
                    onClick={handleSaveMetadataOnly}
                    className="py-3.5 px-5 bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 text-amber-800 rounded-xl font-bold transition-all cursor-pointer active:scale-98 text-sm shrink-0"
                  >
                    ⚡ บันทึกเฉพาะจุดเตือน (ไม่เพิ่มสต็อก)
                  </button>
                </>
              ) : (
                <button
                  id="btn-submit-threshold-only"
                  type="submit"
                  className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white rounded-xl font-bold shadow-md shadow-amber-100 hover:shadow-lg transition-all cursor-pointer active:scale-98 flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                  <Check className="h-5 w-5" />
                  <span>บันทึกการเปลี่ยนจุดแจ้งเตือนพัสดุขั้นต่ำ (ไม่เพิ่มยอดสต็อก)</span>
                </button>
              )}
            </div>
          ) : (
            <button
              id="btn-submit-intake"
              type="submit"
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-md shadow-emerald-100 hover:shadow-lg hover:shadow-emerald-200 transition-all cursor-pointer active:scale-98"
            >
              บันทึกการนำเข้าพัสดุ
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
