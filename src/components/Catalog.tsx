/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Grid, 
  List,
  Download, 
  Printer, 
  Search, 
  Filter, 
  Package, 
  Building, 
  MapPin, 
  AlertTriangle, 
  CheckCircle2, 
  BookOpen, 
  FileText, 
  X, 
  Eye, 
  Sparkles, 
  Layers, 
  Calendar, 
  User, 
  ExternalLink,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  CheckSquare,
  Square,
  ListChecks,
  Check,
  Plus,
  Minus,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle
} from 'lucide-react';
import { Product, Category, User as UserType } from '../types';
import { generateStandaloneHtmlCatalog as buildCatalogHtml } from '../utils/catalogHtmlGenerator';
import { CatalogGridView, CatalogListView } from './CatalogItemViews';
import { CatalogImageModal } from './CatalogImageModal';
import Pagination from './Pagination';

interface CatalogProps {
  products: Product[];
  categories: Category[];
  categoriesList: string[];
  currentUser: UserType;
  onIntake?: (data: {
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
  onWithdraw?: (data: {
    code: string;
    quantity: number;
    recipient: string;
    note?: string;
    operator?: string;
  }) => void;
  onUpdateProduct?: (product: Product) => void;
}

export default function Catalog({
  products,
  categories,
  categoriesList,
  currentUser,
  onIntake,
  onWithdraw,
  onUpdateProduct,
}: CatalogProps) {
  // View Mode: 'GRID' (แสดงรูปภาพ) vs 'LIST' (ไม่แสดงรูปวัสดุ)
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Print View Mode: follows viewMode by default, can also be toggled in preview modal
  const [printPreviewMode, setPrintPreviewMode] = useState<'GRID' | 'LIST'>('GRID');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [selectedBuilding, setSelectedBuilding] = useState('ALL');
  
  // Category-wise pagination states: categoryName -> pageNumber / pageSize
  const [categoryPages, setCategoryPages] = useState<{ [categoryName: string]: number }>({});
  const [categoryPageSizes, setCategoryPageSizes] = useState<{ [categoryName: string]: number }>({});
  
  // Image Lightbox Preview Modal
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string; code: string } | null>(null);

  // Image Upload / Change Modal
  const [imageModalProduct, setImageModalProduct] = useState<Product | null>(null);
  const [isImageModalOpen, setIsImageModalOpen] = useState<boolean>(false);

  const handleOpenImageModal = (prod: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setImageModalProduct(prod);
    setIsImageModalOpen(true);
  };

  const handleSaveProductImage = async (productCode: string, newImageUrl: string | undefined) => {
    const prod = products.find(p => p.code === productCode);
    if (!prod) return;

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const updatedProduct: Product = {
      ...prod,
      imageUrl: newImageUrl,
      updatedAt: timestamp
    };

    if (onUpdateProduct) {
      onUpdateProduct(updatedProduct);
    }
    showToast('success', newImageUrl ? `✅ อัปเดตรูปภาพพัสดุ "${prod.name}" เรียบร้อยแล้ว` : `✅ ลบรูปภาพพัสดุ "${prod.name}" เรียบร้อยแล้ว`);
  };

  // A4 Print & HTML Export Preview Modal
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Quick Action Modals (Intake / Withdraw from Catalog)
  const [intakeModalProduct, setIntakeModalProduct] = useState<Product | null>(null);
  const [intakeQuantity, setIntakeQuantity] = useState<number | ''>(1);
  const [intakeMinStock, setIntakeMinStock] = useState<number>(0);
  const [intakeNote, setIntakeNote] = useState<string>('');

  const [withdrawModalProduct, setWithdrawModalProduct] = useState<Product | null>(null);
  const [withdrawQuantity, setWithdrawQuantity] = useState<number | ''>(1);
  const [withdrawRecipient, setWithdrawRecipient] = useState<string>('');
  const [withdrawNote, setWithdrawNote] = useState<string>('');
  const [withdrawOperator, setWithdrawOperator] = useState<string>(currentUser?.fullName || '');

  // Toast Notification Message
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMsg({ type, text });
    setTimeout(() => {
      setToastMsg(null);
    }, 4500);
  };

  const handleOpenIntakeModal = (prod: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIntakeModalProduct(prod);
    setIntakeQuantity(1);
    setIntakeMinStock(prod.minStock ?? 0);
    setIntakeNote('นำเข้าพัสดุผ่านหน้าแคตตาล็อก');
  };

  const handleOpenWithdrawModal = (prod: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWithdrawModalProduct(prod);
    setWithdrawQuantity(prod.quantity > 0 ? 1 : 0);
    setWithdrawRecipient('');
    setWithdrawNote('');
    setWithdrawOperator(currentUser?.fullName || 'เจ้าหน้าที่พัสดุหอพัก');
  };

  const handleConfirmIntake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeModalProduct) return;
    const qty = Number(intakeQuantity);
    if (!qty || qty <= 0) {
      showToast('error', 'กรุณาระบุจำนวนที่ต้องการนำเข้าให้มากกว่า 0');
      return;
    }

    if (onIntake) {
      onIntake({
        code: intakeModalProduct.code,
        name: intakeModalProduct.name,
        category: intakeModalProduct.category,
        quantity: qty,
        minStock: Number(intakeMinStock),
        unit: intakeModalProduct.unit,
        imageBase64: intakeModalProduct.imageUrl,
        note: intakeNote.trim() || 'นำเข้าพัสดุผ่านหน้าแคตตาล็อก',
        building: intakeModalProduct.building,
        location: intakeModalProduct.location,
      });
      showToast('success', `✅ นำเข้าพัสดุสำเร็จ: เพิ่ม "${intakeModalProduct.name}" จำนวน +${qty} ${intakeModalProduct.unit} เรียบร้อยแล้ว`);
    }
    setIntakeModalProduct(null);
  };

  const handleConfirmWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawModalProduct) return;
    const qty = Number(withdrawQuantity);
    if (!qty || qty <= 0) {
      showToast('error', 'กรุณาระบุจำนวนที่ต้องการเบิกให้มากกว่า 0');
      return;
    }
    if (qty > withdrawModalProduct.quantity) {
      showToast('error', `จำนวนที่เบิก (${qty} ${withdrawModalProduct.unit}) เกินจำนวนคงเหลือในสต็อก (${withdrawModalProduct.quantity} ${withdrawModalProduct.unit})`);
      return;
    }
    if (!withdrawRecipient.trim()) {
      showToast('error', 'กรุณากรอกชื่อผู้ขอเบิก / แผนก / ห้องพัก');
      return;
    }

    if (onWithdraw) {
      onWithdraw({
        code: withdrawModalProduct.code,
        quantity: qty,
        recipient: withdrawRecipient.trim(),
        note: withdrawNote.trim() || 'เบิกจ่ายผ่านหน้าแคตตาล็อก',
        operator: withdrawOperator.trim() || currentUser.fullName
      });
      showToast('success', `✅ เบิกจ่ายพัสดุสำเร็จ: เบิก "${withdrawModalProduct.name}" จำนวน ${qty} ${withdrawModalProduct.unit} ให้แก่ ${withdrawRecipient.trim()} เรียบร้อยแล้ว`);
    }
    setWithdrawModalProduct(null);
  };

  // Today Date formatted for Thailand
  const todayFormatted = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculate stats
  const totalProducts = products.length;
  const totalCategories = categoriesList.length;
  const totalUnits = products.reduce((sum, p) => sum + (p.quantity || 0), 0);
  const lowStockProducts = products.filter(p => p.quantity <= p.minStock && p.quantity > 0);
  const outOfStockProducts = products.filter(p => p.quantity === 0);
  const buildingsList = Array.from(new Set(products.map(p => p.building).filter(Boolean))) as string[];

  // Filter products for interactive display
  const filteredProducts = products.filter(p => {
    // Search
    const matchSearch = 
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.location && p.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (p.building && p.building.toLowerCase().includes(searchTerm.toLowerCase()));

    // Category
    const matchCategory = selectedCategory === 'ALL' || p.category === selectedCategory;

    // Stock Status
    let matchStock = true;
    if (stockFilter === 'IN_STOCK') matchStock = p.quantity > 0;
    if (stockFilter === 'LOW_STOCK') matchStock = p.quantity <= p.minStock && p.quantity > 0;
    if (stockFilter === 'OUT_OF_STOCK') matchStock = p.quantity === 0;

    // Building
    const matchBuilding = selectedBuilding === 'ALL' || p.building === selectedBuilding;

    return matchSearch && matchCategory && matchStock && matchBuilding;
  });

  // Group filtered products by Category
  const groupedProducts: { [catName: string]: Product[] } = {};
  
  // Initialize categories order
  categoriesList.forEach(cat => {
    groupedProducts[cat] = [];
  });
  // Also handle any unlisted categories
  products.forEach(p => {
    const cat = p.category || 'หมวดรูปรวมทั่วไป';
    if (!groupedProducts[cat]) {
      groupedProducts[cat] = [];
    }
  });

  // Populate products
  filteredProducts.forEach(p => {
    const cat = p.category || 'หมวดรูปรวมทั่วไป';
    if (groupedProducts[cat]) {
      groupedProducts[cat].push(p);
    }
  });

  // Print Selection Filter State
  const [printScope, setPrintScope] = useState<'ALL' | 'SELECTED_CATEGORIES' | 'SELECTED_ITEMS'>('ALL');
  const [selectedCategoriesForPrint, setSelectedCategoriesForPrint] = useState<Set<string>>(new Set(categoriesList));
  const [selectedProductCodes, setSelectedProductCodes] = useState<Set<string>>(new Set(products.map(p => p.code)));

  // Sync selected sets when props change
  React.useEffect(() => {
    if (categoriesList.length > 0 && selectedCategoriesForPrint.size === 0) {
      setSelectedCategoriesForPrint(new Set(categoriesList));
    }
  }, [categoriesList]);

  React.useEffect(() => {
    if (products.length > 0 && selectedProductCodes.size === 0) {
      setSelectedProductCodes(new Set(products.map(p => p.code)));
    }
  }, [products]);

  // Handlers for Category Selection
  const toggleCategoryForPrint = (catName: string) => {
    setSelectedCategoriesForPrint(prev => {
      const next = new Set(prev);
      if (next.has(catName)) {
        next.delete(catName);
      } else {
        next.add(catName);
      }
      return next;
    });
  };

  const selectAllCategoriesForPrint = () => {
    setSelectedCategoriesForPrint(new Set(categoriesList));
  };

  const deselectAllCategoriesForPrint = () => {
    setSelectedCategoriesForPrint(new Set());
  };

  // Handlers for Product Item Selection
  const toggleProductForPrint = (code: string) => {
    setSelectedProductCodes(prev => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  const selectAllProductsForPrint = () => {
    setSelectedProductCodes(new Set(products.map(p => p.code)));
  };

  const deselectAllProductsForPrint = () => {
    setSelectedProductCodes(new Set());
  };

  const selectFilteredProductsForPrint = () => {
    setSelectedProductCodes(new Set(filteredProducts.map(p => p.code)));
  };

  const selectLowStockProductsForPrint = () => {
    const lowCodes = products.filter(p => p.quantity <= p.minStock).map(p => p.code);
    setSelectedProductCodes(new Set(lowCodes));
  };

  // Get filtered products list according to active print scope
  const getProductsToExport = () => {
    if (printScope === 'ALL') {
      return products;
    } else if (printScope === 'SELECTED_CATEGORIES') {
      return products.filter(p => selectedCategoriesForPrint.has(p.category));
    } else if (printScope === 'SELECTED_ITEMS') {
      return products.filter(p => selectedProductCodes.has(p.code));
    }
    return products;
  };

  const productsToExport = getProductsToExport();

  // Generate HTML & CSS Standalone Document for A4 Print Export
  const generateStandaloneHtmlCatalog = (modeOverride?: 'GRID' | 'LIST') => {
    return buildCatalogHtml({
      exportProductsList: getProductsToExport(),
      allProducts: products,
      categoriesList,
      currentUser,
      printScope,
      viewMode: modeOverride || printPreviewMode || viewMode,
      todayFormatted
    });
  };

  // Check selection before print
  const checkSelectionBeforePrint = () => {
    if (productsToExport.length === 0) {
      alert('⚠️ ไม่พบรายการวัสดุอุปกรณ์ที่เลือกพิมพ์ กรุณาเลือกอย่างน้อย 1 หมวดหมู่หรือ 1 รายการก่อนทำการพิมพ์เอกสาร');
      return false;
    }
    return true;
  };

  // Download Action Handler
  const handleDownloadHtml = (modeToUse?: 'GRID' | 'LIST') => {
    if (!checkSelectionBeforePrint()) return;
    const mode = modeToUse || printPreviewMode || viewMode;
    const htmlString = generateStandaloneHtmlCatalog(mode);
    const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Catalog_Material_A4_${mode}_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Print Action Handler
  const handlePrint = (modeToUse?: 'GRID' | 'LIST') => {
    if (!checkSelectionBeforePrint()) return;
    const mode = modeToUse || printPreviewMode || viewMode;
    const htmlString = generateStandaloneHtmlCatalog(mode);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlString);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const handleOpenPreviewModal = (modeToUse?: 'GRID' | 'LIST') => {
    if (!checkSelectionBeforePrint()) return;
    if (modeToUse) {
      setPrintPreviewMode(modeToUse);
    } else {
      setPrintPreviewMode(viewMode);
    }
    setIsPreviewModalOpen(true);
  };

  return (
    <div id="catalog-component-view" className="space-y-6">
      
      {/* HEADER TITLE BANNER */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-sm shrink-0 mt-0.5">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                แคตตาล็อกวัสดุและอุปกรณ์
              </h2>
              <span className="px-2.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-bold rounded-full">
                Grid Layout & A4 PDF
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              แสดงรายการพัสดุอุปกรณ์จำแนกตามหมวดหมู่อย่างเป็นระเบียบ พร้อมรูปภาพ คุณลักษณะ และเลือกพิมพ์เฉพาะหมวด/รายการที่ต้องการได้
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleOpenPreviewModal}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all cursor-pointer border border-slate-200"
          >
            <Eye className="h-4 w-4 text-slate-500" />
            <span>ดูตัวอย่าง A4</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition-all cursor-pointer border border-indigo-200"
          >
            <Printer className="h-4 w-4 text-indigo-600" />
            <span>พิมพ์ A4 (Print PDF)</span>
          </button>

          <button
            onClick={handleDownloadHtml}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>ดาวน์โหลดแคตตาล็อก HTML/CSS</span>
          </button>
        </div>
      </div>

      {/* PRINT SELECTION OPTIONS PANEL */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-400/30 shrink-0">
              <ListChecks className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base tracking-tight text-white flex items-center gap-2">
                เลือกขอบเขตการพิมพ์แคตตาล็อก A4
                <span className="text-[10px] bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full font-normal border border-indigo-400/30">
                  พิมพ์เฉพาะหมวด/เฉพาะพัสดุ
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                กำหนดหมวดหมู่ที่ต้องการ หรือเลือกเฉพาะรายการพัสดุอุปกรณ์เพื่อออกเอกสารพิมพ์หรือไฟล์ HTML
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-xs px-3.5 py-1.5 rounded-xl border border-white/15 text-xs font-semibold shrink-0">
            <span className="text-slate-300">จำนวนที่เลือกพิมพ์:</span>
            <span className="text-indigo-300 font-extrabold text-sm">
              {productsToExport.length} / {products.length} รายการ
            </span>
          </div>
        </div>

        {/* Mode Radio Switches */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={() => setPrintScope('ALL')}
            className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
              printScope === 'ALL'
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 ${printScope === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="font-bold text-xs">1. พิมพ์พัสดุทั้งหมด</div>
              <div className="text-[10px] text-slate-300">ทุกหมวดหมู่ ({products.length} รายการ)</div>
            </div>
          </button>

          <button
            onClick={() => setPrintScope('SELECTED_CATEGORIES')}
            className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
              printScope === 'SELECTED_CATEGORIES'
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 ${printScope === 'SELECTED_CATEGORIES' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <div className="font-bold text-xs">2. เลือกเฉพาะบางหมวดหมู่</div>
              <div className="text-[10px] text-slate-300">ระบุกลุ่มพัสดุ ({selectedCategoriesForPrint.size}/{categoriesList.length} หมวด)</div>
            </div>
          </button>

          <button
            onClick={() => setPrintScope('SELECTED_ITEMS')}
            className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
              printScope === 'SELECTED_ITEMS'
                ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 ${printScope === 'SELECTED_ITEMS' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
              <CheckSquare className="h-4 w-4" />
            </div>
            <div>
              <div className="font-bold text-xs">3. เลือกเฉพาะรายการวัสดุ</div>
              <div className="text-[10px] text-slate-300">ติ๊กเลือกการ์ดพัสดุ ({selectedProductCodes.size}/{products.length} รายการ)</div>
            </div>
          </button>
        </div>

        {/* Category Selection Subpanel */}
        {printScope === 'SELECTED_CATEGORIES' && (
          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-indigo-400" /> ติ๊กเลือกหมวดหมู่ที่ต้องการพิมพ์ลงในเอกสาร:
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={selectAllCategoriesForPrint}
                  className="text-[11px] text-indigo-300 hover:text-white underline cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <span className="text-slate-600">|</span>
                <button
                  onClick={deselectAllCategoriesForPrint}
                  className="text-[11px] text-rose-300 hover:text-white underline cursor-pointer"
                >
                  ยกเลิกทั้งหมด
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {categoriesList.map(cat => {
                const isSelected = selectedCategoriesForPrint.has(cat);
                const catCount = products.filter(p => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCategoryForPrint(cat)}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-500/30 border-indigo-400 text-white shadow-xs'
                        : 'bg-black/20 border-white/5 text-slate-400 hover:bg-black/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-indigo-400 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-500 shrink-0" />
                      )}
                      <span className="truncate">{cat}</span>
                    </div>
                    <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-slate-300 ml-1 shrink-0">
                      {catCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Item Selection Quick Action Bar */}
        {printScope === 'SELECTED_ITEMS' && (
          <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                <CheckSquare className="h-3.5 w-3.5 text-indigo-400" /> ปุ่มลัดเลือกรายการพัสดุ (หรือติ๊กเลือกที่การ์ดพัสดุด้านล่าง):
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={selectAllProductsForPrint}
                  className="px-2.5 py-1 bg-indigo-500/30 hover:bg-indigo-500/50 border border-indigo-400/40 text-indigo-200 rounded-lg text-xs font-bold cursor-pointer"
                >
                  เลือกทั้งหมด ({products.length})
                </button>
                {filteredProducts.length < products.length && (
                  <button
                    onClick={selectFilteredProductsForPrint}
                    className="px-2.5 py-1 bg-sky-500/30 hover:bg-sky-500/50 border border-sky-400/40 text-sky-200 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    เลือกเฉพาะที่กรองอยู่ ({filteredProducts.length})
                  </button>
                )}
                <button
                  onClick={selectLowStockProductsForPrint}
                  className="px-2.5 py-1 bg-amber-500/30 hover:bg-amber-500/50 border border-amber-400/40 text-amber-200 rounded-lg text-xs font-bold cursor-pointer"
                >
                  เลือกเฉพาะใกล้หมด ({lowStockProducts.length})
                </button>
                <button
                  onClick={deselectAllProductsForPrint}
                  className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/30 text-rose-300 rounded-lg text-xs font-bold cursor-pointer"
                >
                  ยกเลิกทั้งหมด
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* QUICK STATS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">หมวดหมู่อุปกรณ์</p>
            <p className="text-lg font-extrabold text-slate-900">{totalCategories} หมวด</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">พัสดุทั้งหมด</p>
            <p className="text-lg font-extrabold text-slate-900">{totalProducts} รายการ</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">พัสดุใกล้หมด</p>
            <p className="text-lg font-extrabold text-amber-600">{lowStockProducts.length} รายการ</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">จำนวนชิ้นรวม</p>
            <p className="text-lg font-extrabold text-indigo-700">{totalUnits.toLocaleString()} ชิ้น</p>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR - COMPACT SELECTION CONTROLS */}
      <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          {/* Search Bar */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCategoryPages({});
              }}
              placeholder="ค้นหารหัส, ชื่อพัสดุ, จุดเก็บ..."
              className="w-full pl-8.5 pr-8 py-1.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            {searchTerm && (
              <button 
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCategoryPages({});
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                title="ล้างข้อความค้นหา"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown Selection */}
          <div className="relative min-w-[160px] sm:w-auto">
            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-600">
              <Layers className="h-3.5 w-3.5" />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCategoryPages({});
              }}
              className="w-full pl-8 pr-7 py-1.5 sm:py-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer appearance-none"
              title="เลือกหมวดหมู่พัสดุ"
            >
              <option value="ALL">📁 ทุกหมวดหมู่ ({products.length})</option>
              {categoriesList.map(cat => {
                const count = products.filter(p => p.category === cat).length;
                return (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                );
              })}
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <ChevronDown className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Stock Condition Dropdown Selection */}
          <div className="relative min-w-[145px] sm:w-auto">
            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-600">
              <Filter className="h-3.5 w-3.5" />
            </div>
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as any);
                setCategoryPages({});
              }}
              className="w-full pl-8 pr-7 py-1.5 sm:py-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer appearance-none"
              title="เลือกสถานะสต็อก"
            >
              <option value="ALL">📦 สถานะทั้งหมด ({products.length})</option>
              <option value="IN_STOCK">🟢 มีในสต็อก ({products.filter(p => p.quantity > 0).length})</option>
              <option value="LOW_STOCK">🟡 ใกล้หมด ({lowStockProducts.length})</option>
              <option value="OUT_OF_STOCK">🔴 หมดคลัง ({outOfStockProducts.length})</option>
            </select>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <ChevronDown className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Building Selection Dropdown */}
          {buildingsList.length > 0 && (
            <div className="relative min-w-[130px] sm:w-auto">
              <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-sky-600">
                <Building className="h-3.5 w-3.5" />
              </div>
              <select
                value={selectedBuilding}
                onChange={(e) => {
                  setSelectedBuilding(e.target.value);
                  setCategoryPages({});
                }}
                className="w-full pl-8 pr-7 py-1.5 sm:py-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer appearance-none"
                title="เลือกอาคารสถานที่"
              >
                <option value="ALL">🏢 ทุกอาคาร</option>
                {buildingsList.map(bldg => {
                  const count = products.filter(p => p.building === bldg).length;
                  return (
                    <option key={bldg} value={bldg}>
                      {bldg} ({count})
                    </option>
                  );
                })}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <ChevronDown className="h-3.5 w-3.5" />
              </div>
            </div>
          )}

          {/* Reset Filters Button */}
          {(searchTerm || selectedCategory !== 'ALL' || stockFilter !== 'ALL' || selectedBuilding !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
                setStockFilter('ALL');
                setSelectedBuilding('ALL');
                setCategoryPages({});
              }}
              className="px-2.5 py-1.5 sm:py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors shrink-0"
              title="ล้างเงื่อนไขการค้นหาและตัวกรองทั้งหมด"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ล้างตัวกรอง</span>
            </button>
          )}

          {/* View Mode Toggle: Grid vs List */}
          <div className="flex items-center gap-1 bg-indigo-50/80 p-1 rounded-xl border border-indigo-100 shrink-0 self-end md:self-center ml-auto">
            <button
              type="button"
              onClick={() => {
                setViewMode('GRID');
                setPrintPreviewMode('GRID');
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'GRID'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-700 hover:bg-indigo-100/70'
              }`}
              title="แสดงผลแบบกริด พร้อมรูปภาพประกอบ"
            >
              <Grid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">แบบกริด</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('LIST');
                setPrintPreviewMode('LIST');
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'LIST'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-700 hover:bg-indigo-100/70'
              }`}
              title="แสดงผลแบบลิสตาราง ไม่มีรูปภาพ"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">แบบลิส</span>
            </button>
          </div>
        </div>

        {/* Quick Category Filter Pills */}
        {categoriesList.length > 0 && (
          <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setCategoryPages({});
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                selectedCategory === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              ทั้งหมด ({products.length})
            </button>
            {categoriesList.map((cat) => {
              const count = products.filter((p) => p.category === cat).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setCategoryPages({});
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      selectedCategory === cat
                        ? 'bg-indigo-700/80 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Results Count Tag when filtering is active */}
        {(searchTerm || selectedCategory !== 'ALL' || stockFilter !== 'ALL' || selectedBuilding !== 'ALL') && (
          <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <span>แสดงผล:</span>
              <span className="font-bold text-indigo-600">{filteredProducts.length}</span>
              <span>จากทั้งหมด {products.length} รายการ</span>
            </div>
          </div>
        )}
      </div>

      {/* CATALOG GRID SECTIONS BY CATEGORY */}
      <div className="space-y-8">
        {Object.keys(groupedProducts).map(catName => {
          const catItems = groupedProducts[catName];
          if (catItems.length === 0) return null;

          const catObj = categories.find(c => c.name === catName);

          // Category Pagination Calculations
          const defaultPageSize = viewMode === 'GRID' ? 8 : 10;
          const catPageSize = categoryPageSizes[catName] || defaultPageSize;
          const totalPages = Math.max(1, Math.ceil(catItems.length / catPageSize));
          const catPage = categoryPages[catName] || 1;
          const safeCatPage = Math.min(catPage, totalPages);
          const paginatedCatItems = catItems.slice((safeCatPage - 1) * catPageSize, safeCatPage * catPageSize);

          return (
            <div key={catName} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              
              {/* Category Header Bar */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 px-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-1.5 bg-indigo-500/20 border border-indigo-400/30 rounded-lg text-indigo-300 shrink-0">
                    <Layers className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base tracking-tight truncate">
                    {catName}
                  </h3>
                  {catObj?.folderId && (
                    <span className="hidden sm:inline-block text-[10px] bg-white/10 text-slate-300 px-2 py-0.5 rounded font-mono">
                      Folder ID: {catObj.folderId}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {printScope === 'SELECTED_ITEMS' && (
                    <button
                      type="button"
                      onClick={() => {
                        const catCodes = catItems.map(p => p.code);
                        const allSelected = catCodes.every(code => selectedProductCodes.has(code));
                        setSelectedProductCodes(prev => {
                          const next = new Set(prev);
                          if (allSelected) {
                            catCodes.forEach(c => next.delete(c));
                          } else {
                            catCodes.forEach(c => next.add(c));
                          }
                          return next;
                        });
                      }}
                      className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-indigo-200 hover:text-white rounded-lg text-xs font-semibold transition-all cursor-pointer border border-white/10 flex items-center gap-1.5"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-indigo-300" />
                      <span>เลือกทั้งหมวด ({catItems.length})</span>
                    </button>
                  )}
                  <span className="px-3 py-1 bg-white/10 backdrop-blur-xs text-xs font-bold rounded-full text-indigo-200 border border-white/10">
                    {catItems.length} รายการ
                  </span>
                </div>
              </div>

              {/* Items Layout: Conditional Grid (With Images) vs List (Table Without Images) */}
              {viewMode === 'GRID' ? (
                <CatalogGridView
                  catItems={paginatedCatItems}
                  printScope={printScope}
                  selectedProductCodes={selectedProductCodes}
                  toggleProductForPrint={toggleProductForPrint}
                  setPreviewImage={setPreviewImage}
                  onOpenImageModal={handleOpenImageModal}
                  handleOpenWithdrawModal={handleOpenWithdrawModal}
                  handleOpenIntakeModal={handleOpenIntakeModal}
                />
              ) : (
                <CatalogListView
                  catItems={paginatedCatItems}
                  printScope={printScope}
                  selectedProductCodes={selectedProductCodes}
                  toggleProductForPrint={toggleProductForPrint}
                  onOpenImageModal={handleOpenImageModal}
                  handleOpenWithdrawModal={handleOpenWithdrawModal}
                  handleOpenIntakeModal={handleOpenIntakeModal}
                />
              )}

              {/* Per-Category Pagination Footer */}
              {catItems.length > 0 && (
                <Pagination
                  currentPage={safeCatPage}
                  totalItems={catItems.length}
                  pageSize={catPageSize}
                  onPageChange={(page) => {
                    setCategoryPages(prev => ({ ...prev, [catName]: page }));
                  }}
                  onPageSizeChange={(size) => {
                    setCategoryPageSizes(prev => ({ ...prev, [catName]: size }));
                    setCategoryPages(prev => ({ ...prev, [catName]: 1 }));
                  }}
                  pageSizeOptions={viewMode === 'GRID' ? [4, 8, 12, 24, 48] : [5, 10, 20, 50]}
                  itemName="รายการ"
                />
              )}
            </div>
          );
        })}

        {filteredProducts.length === 0 && (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-xs space-y-3">
            <Package className="h-12 w-12 text-slate-300 mx-auto stroke-1" />
            <h3 className="font-bold text-slate-800 text-sm">ไม่พบรายการพัสดุอุปกรณ์ตามเงื่อนไข</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อุปกรณ์อื่นเพื่อดูรายการพัสดุในแคตตาล็อก
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
                setStockFilter('ALL');
              }}
              className="px-4 py-2 bg-indigo-50 text-indigo-600 font-bold text-xs rounded-xl hover:bg-indigo-100 transition-colors cursor-pointer"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        )}
      </div>

      {/* IMAGE LIGHTBOX PREVIEW MODAL */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded mr-2">
                  {previewImage.code}
                </span>
                <span className="font-bold text-xs sm:text-sm">{previewImage.title}</span>
              </div>
              <button
                onClick={() => setPreviewImage(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[70vh]">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-full max-w-full object-contain rounded-lg shadow-sm"
              />
            </div>
            <div className="p-3 bg-white border-t border-slate-200 flex justify-between items-center text-xs">
              <a
                href={previewImage.url}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 hover:underline flex items-center gap-1 font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5" /> เปิดรูปเต็มในแท็บใหม่
              </a>
              <button
                onClick={() => setPreviewImage(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INTAKE POPUP MODAL */}
      {intakeModalProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up my-auto">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-emerald-700 to-teal-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/20 rounded-xl">
                  <Plus className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base leading-tight">นำเข้าพัสดุ / เพิ่มสต็อก</h3>
                  <p className="text-[11px] text-emerald-100">บันทึกรับพัสดุเข้าคลังสโตร์จากหน้าแคตตาล็อก</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIntakeModalProduct(null)}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmIntake} className="p-5 space-y-4">
              {/* Product Info Card Summary */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3.5">
                <div className="w-14 h-14 bg-white rounded-lg border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {intakeModalProduct.imageUrl ? (
                    <img
                      src={intakeModalProduct.imageUrl}
                      alt={intakeModalProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="h-6 w-6 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono text-[10px] font-bold rounded">
                      {intakeModalProduct.code}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate">
                      {intakeModalProduct.category}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                    {intakeModalProduct.name}
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1">
                    <span>คงเหลือปัจจุบัน: <strong className="text-slate-900 font-extrabold">{intakeModalProduct.quantity} {intakeModalProduct.unit}</strong></span>
                    {(intakeModalProduct.building || intakeModalProduct.location) && (
                      <span className="text-slate-400">| 📍 {intakeModalProduct.building || ''} {intakeModalProduct.location || ''}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quantity Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  จำนวนที่นำเข้า ({intakeModalProduct.unit}) <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIntakeQuantity(prev => Math.max(1, (Number(prev) || 1) - 1))}
                    className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    required
                    min="1"
                    value={intakeQuantity}
                    onChange={(e) => setIntakeQuantity(e.target.value !== '' ? Number(e.target.value) : '')}
                    className="flex-1 px-4 py-2.5 bg-slate-50 border-2 border-emerald-500/40 rounded-xl text-center text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    placeholder="ระบุจำนวน..."
                  />
                  <button
                    type="button"
                    onClick={() => setIntakeQuantity(prev => (Number(prev) || 0) + 1)}
                    className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Quick Add Pills */}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-400 font-medium">เพิ่มด่วน:</span>
                  {[5, 10, 20, 50].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setIntakeQuantity(prev => (Number(prev) || 0) + val)}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      +{val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Real-time Math Summary Preview */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div className="text-emerald-800">
                  <span className="text-[11px] block text-emerald-600">คำนวณยอดสต็อก:</span>
                  <strong>{intakeModalProduct.quantity}</strong> + <strong>{Number(intakeQuantity) || 0}</strong>
                </div>
                <div className="text-right">
                  <span className="text-[11px] block text-emerald-600 font-medium">ยอดคงเหลือใหม่</span>
                  <span className="text-base font-extrabold text-emerald-700">
                    {intakeModalProduct.quantity + (Number(intakeQuantity) || 0)} {intakeModalProduct.unit}
                  </span>
                </div>
              </div>

              {/* Threshold minStock (Admin / Staff editable) */}
              {(currentUser.role === 'Admin' || currentUser.role === 'Staff') && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    จุดแจ้งเตือนพัสดุขั้นต่ำ ({intakeModalProduct.unit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={intakeMinStock}
                    onChange={(e) => setIntakeMinStock(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    placeholder="เตือนเมื่อเหลือเท่ากับหรือน้อยกว่า..."
                  />
                </div>
              )}

              {/* Note / Reference */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  หมายเหตุ / เอกสารอ้างอิง
                </label>
                <input
                  type="text"
                  value={intakeNote}
                  onChange={(e) => setIntakeNote(e.target.value)}
                  placeholder="เช่น ใบส่งของเลขที่..., ซื้อเพิ่มจากร้าน..., บริจาค"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIntakeModalProduct(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                >
                  <Check className="h-4 w-4" />
                  <span>ยืนยันนำเข้าพัสดุ (+{Number(intakeQuantity) || 0} {intakeModalProduct.unit})</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WITHDRAW POPUP MODAL */}
      {withdrawModalProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-scale-up my-auto">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-indigo-700 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/20 rounded-xl">
                  <ArrowUpRight className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base leading-tight">เบิกจ่ายพัสดุอุปกรณ์</h3>
                  <p className="text-[11px] text-indigo-100">บันทึกตัดสต็อกและส่งมอบพัสดุจากหน้าแคตตาล็อก</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWithdrawModalProduct(null)}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmWithdraw} className="p-5 space-y-4">
              {/* Product Info Card Summary */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3.5">
                <div className="w-14 h-14 bg-white rounded-lg border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {withdrawModalProduct.imageUrl ? (
                    <img
                      src={withdrawModalProduct.imageUrl}
                      alt={withdrawModalProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="h-6 w-6 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono text-[10px] font-bold rounded">
                      {withdrawModalProduct.code}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate">
                      {withdrawModalProduct.category}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                    {withdrawModalProduct.name}
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1">
                    <span>คงเหลือในคลัง: <strong className={withdrawModalProduct.quantity === 0 ? 'text-rose-600 font-extrabold' : 'text-slate-900 font-extrabold'}>{withdrawModalProduct.quantity} {withdrawModalProduct.unit}</strong></span>
                    {(withdrawModalProduct.building || withdrawModalProduct.location) && (
                      <span className="text-slate-400">| 📍 {withdrawModalProduct.building || ''} {withdrawModalProduct.location || ''}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Out of Stock Warning */}
              {withdrawModalProduct.quantity === 0 ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center space-y-1.5">
                  <AlertCircle className="h-6 w-6 text-rose-500 mx-auto" />
                  <p className="text-xs font-bold text-rose-800">พัสดุรายการนี้หมดคลัง ไม่สามารถทำรายการเบิกได้</p>
                  <p className="text-[11px] text-rose-600">กรุณาทำรายการนำเข้าพัสดุเพื่อเพิ่มยอดคงเหลือก่อนเบิก</p>
                </div>
              ) : (
                <>
                  {/* Quantity Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      จำนวนที่ต้องการเบิก ({withdrawModalProduct.unit}) <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setWithdrawQuantity(prev => Math.max(1, (Number(prev) || 1) - 1))}
                        className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="number"
                        required
                        min="1"
                        max={withdrawModalProduct.quantity}
                        value={withdrawQuantity}
                        onChange={(e) => setWithdrawQuantity(e.target.value !== '' ? Number(e.target.value) : '')}
                        className="flex-1 px-4 py-2.5 bg-slate-50 border-2 border-indigo-500/40 rounded-xl text-center text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        placeholder="ระบุจำนวน..."
                      />
                      <button
                        type="button"
                        onClick={() => setWithdrawQuantity(prev => Math.min(withdrawModalProduct.quantity, (Number(prev) || 0) + 1))}
                        className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Quick Selection Buttons */}
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400 font-medium">เบิกด่วน:</span>
                        {[1, 2, 5].filter(v => v <= withdrawModalProduct.quantity).map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setWithdrawQuantity(val)}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 rounded-md font-semibold transition-colors cursor-pointer"
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setWithdrawQuantity(withdrawModalProduct.quantity)}
                        className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 font-bold rounded-md hover:bg-indigo-100 transition-colors cursor-pointer"
                      >
                        เบิกทั้งหมด ({withdrawModalProduct.quantity})
                      </button>
                    </div>
                  </div>

                  {/* Real-time Math Summary Preview */}
                  <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex items-center justify-between text-xs">
                    <div className="text-indigo-900">
                      <span className="text-[11px] block text-indigo-600">คำนวณยอดสต็อก:</span>
                      <strong>{withdrawModalProduct.quantity}</strong> - <strong>{Number(withdrawQuantity) || 0}</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] block text-indigo-600 font-medium">ยอดคงเหลือหลังเบิก</span>
                      <span className={`text-base font-extrabold ${Math.max(0, withdrawModalProduct.quantity - (Number(withdrawQuantity) || 0)) <= withdrawModalProduct.minStock ? 'text-amber-600' : 'text-indigo-700'}`}>
                        {Math.max(0, withdrawModalProduct.quantity - (Number(withdrawQuantity) || 0))} {withdrawModalProduct.unit}
                      </span>
                    </div>
                  </div>

                  {/* Recipient Input */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      ผู้ขอเบิก / แผนก / ห้องพัก <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={withdrawRecipient}
                      onChange={(e) => setWithdrawRecipient(e.target.value)}
                      placeholder="เช่น อ.สมชาย (หอพักชาย 1), ช่างประจำอาคาร, ห้อง 304"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>

                  {/* Purpose / Note */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      วัตถุประสงค์ / หมายเหตุการเบิก
                    </label>
                    <input
                      type="text"
                      value={withdrawNote}
                      onChange={(e) => setWithdrawNote(e.target.value)}
                      placeholder="เช่น ซ่อมก๊อกน้ำห้องน้ำรวมชั้น 2, เตรียมงานกิจกรรมหอพัก"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>

                  {/* Operator */}
                  <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-500 flex items-center justify-between">
                    <span>ผู้บันทึกรายการ:</span>
                    <strong className="text-slate-800 font-semibold">{currentUser.fullName} ({currentUser.role})</strong>
                  </div>
                </>
              )}

              {/* Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setWithdrawModalProduct(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  ยกเลิก
                </button>
                {withdrawModalProduct.quantity > 0 && (
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                  >
                    <Check className="h-4 w-4" />
                    <span>ยืนยันการเบิกจ่าย (-{Number(withdrawQuantity) || 0} {withdrawModalProduct.unit})</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST FEEDBACK BANNER */}
      {toastMsg && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-xl border text-xs sm:text-sm font-bold flex items-center gap-2 animate-bounce-short ${
          toastMsg.type === 'success'
            ? 'bg-emerald-900 text-white border-emerald-700 shadow-emerald-950/20'
            : 'bg-rose-900 text-white border-rose-700 shadow-rose-950/20'
        }`}>
          {toastMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          )}
          <span>{toastMsg.text}</span>
          <button
            onClick={() => setToastMsg(null)}
            className="ml-2 text-white/70 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* IN-APP A4 PRINT PREVIEW MODAL */}
      {isPreviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30 text-indigo-400">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base leading-tight">ตัวอย่างเอกสาร A4 สำหรับพิมพ์ / PDF</h3>
                  <p className="text-[10px] text-slate-400">
                    หน้า 1: บัญชีคุมยอดตรวจนับสต็อก | หน้า 2: สรุปหมวดหมู่ | หน้า 3+: แยกหมวดละหน้า (มีรูปภาพ)
                  </p>
                </div>
              </div>

              {/* Mode Switcher in Preview Modal */}
              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('GRID')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    (printPreviewMode || viewMode) === 'GRID'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  แบบการ์ดกริด (มีรูป)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('LIST')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    (printPreviewMode || viewMode) === 'LIST'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  แบบตารางตรวจนับ (มีรูป)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePrint(printPreviewMode || viewMode)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                >
                  <Printer className="h-3.5 w-3.5" /> สั่งพิมพ์ A4
                </button>
                <button
                  onClick={() => handleDownloadHtml(printPreviewMode || viewMode)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer border border-slate-700"
                >
                  <Download className="h-3.5 w-3.5" /> โหลด HTML
                </button>
                <button
                  onClick={() => setIsPreviewModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Preview Iframe Body */}
            <div className="flex-1 bg-slate-200/80 p-4 overflow-y-auto flex justify-center">
              <iframe
                title="A4 Catalog Preview"
                srcDoc={generateStandaloneHtmlCatalog(printPreviewMode || viewMode)}
                className="w-full max-w-[210mm] min-h-[297mm] bg-white shadow-2xl border border-slate-300 rounded-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT IMAGE UPLOAD / CHANGE MODAL */}
      <CatalogImageModal
        product={imageModalProduct}
        categoriesData={categories}
        isOpen={isImageModalOpen}
        onClose={() => {
          setIsImageModalOpen(false);
          setImageModalProduct(null);
        }}
        onSaveImage={handleSaveProductImage}
      />

    </div>
  );
}
