/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Grid, 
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
  CheckSquare,
  Square,
  ListChecks,
  Check
} from 'lucide-react';
import { Product, Category, User as UserType } from '../types';

interface CatalogProps {
  products: Product[];
  categories: Category[];
  categoriesList: string[];
  currentUser: UserType;
}

export default function Catalog({
  products,
  categories,
  categoriesList,
  currentUser,
}: CatalogProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  
  // Image Lightbox Preview Modal
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string; code: string } | null>(null);

  // A4 Print & HTML Export Preview Modal
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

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

    return matchSearch && matchCategory && matchStock;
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
  const generateStandaloneHtmlCatalog = () => {
    const exportProductsList = getProductsToExport();

    // Organize selected products by category for export
    const exportGrouped: { [catName: string]: Product[] } = {};
    categoriesList.forEach(cat => {
      exportGrouped[cat] = [];
    });
    exportProductsList.forEach(p => {
      const cat = p.category || 'หมวดรูปรวมทั่วไป';
      if (!exportGrouped[cat]) exportGrouped[cat] = [];
      exportGrouped[cat].push(p);
    });

    const activeCategories = Object.keys(exportGrouped).filter(cat => exportGrouped[cat].length > 0);
    const exportTotalUnits = exportProductsList.reduce((sum, p) => sum + (p.quantity || 0), 0);
    const exportLowStock = exportProductsList.filter(p => p.quantity <= p.minStock && p.quantity > 0);
    const exportOutOfStock = exportProductsList.filter(p => p.quantity === 0);

    let printScopeDesc = `พิมพ์พัสดุทุกหมวดหมู่ (${products.length} รายการ)`;
    if (printScope === 'SELECTED_CATEGORIES') {
      printScopeDesc = `พิมพ์เฉพาะ ${activeCategories.length} หมวดหมู่ที่เลือก (${exportProductsList.length} รายการ)`;
    } else if (printScope === 'SELECTED_ITEMS') {
      printScopeDesc = `พิมพ์เฉพาะรายการที่ระบุ (${exportProductsList.length} จาก ${products.length} รายการ)`;
    }

    const htmlContent = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>แคตตาล็อกวัสดุและอุปกรณ์สโตร์หอพัก - A4 Catalog</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700;800&display=swap');
    
    @page {
      size: A4 portrait;
      margin: 12mm 10mm 15mm 22mm; /* เว้นขอบซ้าย 22mm สำหรับเย็บเล่ม */
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: 'Sarabun', 'TH Sarabun New', sans-serif;
      margin: 0;
      padding: 0;
      background-color: #f8fafc;
      color: #0f172a;
      font-size: 11pt;
      line-height: 1.4;
    }

    /* Screen Preview Container */
    .export-container {
      max-width: 210mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 0;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
      position: relative;
    }

    /* Print Specific Styles */
    @media print {
      body {
        background: #ffffff;
      }
      .export-container {
        box-shadow: none;
        max-width: 100%;
        margin: 0;
      }
      .no-print {
        display: none !important;
      }
    }

    /* ==================== COVER PAGE DESIGN (LIGHT & INK-SAVING) ==================== */
    .cover-page {
      min-height: 285mm;
      padding: 18mm 16mm 15mm 24mm; /* เว้นระยะซ้าย 24mm สำหรับเย็บเล่ม */
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #ffffff;
      color: #0f172a;
      position: relative;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
      border-left: 6px solid #4f46e5; /* แถบสีสดใสแนวตั้งขอบซ้ายสำหรับเข้าเล่ม */
    }

    /* Colorful Top Accent Line */
    .cover-top-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      background: linear-gradient(90deg, #4f46e5 0%, #06b6d4 33%, #10b981 66%, #f59e0b 100%);
    }

    /* Subtle Binding Guide Line */
    .cover-binding-guide {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 18mm;
      width: 1px;
      border-left: 1px dashed #cbd5e1;
      opacity: 0.6;
      pointer-events: none;
    }

    .cover-header {
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 20px;
      position: relative;
      z-index: 2;
    }

    .cover-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #e0e7ff;
      border: 1px solid #c7d2fe;
      color: #3730a3;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 10pt;
      font-weight: 700;
      letter-spacing: 0.3px;
      margin-bottom: 14px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    }

    .cover-title {
      font-size: 26pt;
      font-weight: 800;
      line-height: 1.25;
      margin: 10px 0 8px 0;
      color: #0f172a;
      letter-spacing: -0.5px;
    }

    .cover-subtitle {
      font-size: 12.5pt;
      color: #4f46e5;
      font-weight: 600;
      margin: 0;
      border-left: 4px solid #6366f1;
      padding-left: 12px;
    }

    .cover-body {
      position: relative;
      z-index: 2;
      margin: 25px 0;
    }

    .cover-stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 15px;
      margin-bottom: 25px;
    }

    .cover-stat-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px;
      text-align: center;
      position: relative;
      overflow: hidden;
    }

    .cover-stat-card.stat-indigo { border-top: 4px solid #4f46e5; }
    .cover-stat-card.stat-sky { border-top: 4px solid #0284c7; }
    .cover-stat-card.stat-emerald { border-top: 4px solid #10b981; }

    .cover-stat-val {
      font-size: 24pt;
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 4px;
    }

    .stat-indigo .cover-stat-val { color: #4338ca; }
    .stat-sky .cover-stat-val { color: #0284c7; }
    .stat-emerald .cover-stat-val { color: #059669; }

    .cover-stat-lbl {
      font-size: 9.5pt;
      color: #475569;
      font-weight: 600;
    }

    .cover-meta-table {
      width: 100%;
      border-collapse: collapse;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
    }

    .cover-meta-table td {
      padding: 11px 16px;
      font-size: 10pt;
      border-bottom: 1px solid #f1f5f9;
    }

    .cover-meta-table tr:nth-child(even) {
      background-color: #fafafa;
    }

    .cover-meta-table tr:last-child td {
      border-bottom: none;
    }

    .cover-meta-label {
      color: #475569;
      font-weight: 600;
      width: 38%;
    }

    .cover-meta-value {
      color: #0f172a;
      font-weight: 700;
    }

    .cover-footer {
      border-top: 2px solid #e2e8f0;
      padding-top: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9pt;
      color: #64748b;
      position: relative;
      z-index: 2;
    }

    /* ==================== CONTENT PAGES ==================== */
    .catalog-page {
      padding: 10mm 12mm 15mm 24mm; /* เว้นขอบซ้าย 24mm สำหรับเจาะรู/เย็บเล่ม */
    }

    /* Page Running Header */
    .running-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 8px;
      margin-bottom: 16px;
      font-size: 9pt;
      color: #64748b;
    }

    .running-header-title {
      font-weight: 700;
      color: #334155;
    }

    /* Table of Contents / Summary Table */
    .summary-section {
      margin-bottom: 24px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 16px;
      page-break-inside: avoid;
    }

    .summary-title {
      font-size: 12pt;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 10px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .toc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5pt;
    }

    .toc-table th {
      background: #e2e8f0;
      color: #334155;
      font-weight: 700;
      text-align: left;
      padding: 6px 10px;
      border-bottom: 1px solid #cbd5e1;
    }

    .toc-table td {
      padding: 6px 10px;
      border-bottom: 1px solid #e2e8f0;
    }

    /* Category Block */
    .category-block {
      margin-bottom: 22px;
      page-break-inside: auto;
    }

    .category-header {
      background: linear-gradient(90deg, #312e81 0%, #4338ca 100%);
      color: #ffffff;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 12pt;
      font-weight: 700;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      page-break-after: avoid;
      break-after: avoid;
    }

    .category-count-tag {
      background: rgba(255, 255, 255, 0.2);
      color: #ffffff;
      font-size: 9pt;
      font-weight: 600;
      padding: 2px 10px;
      border-radius: 12px;
    }

    /* 3-COLUMN A4 GRID FOR CARDS */
    .products-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      page-break-inside: auto;
    }

    .product-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-inside: avoid;
      break-inside: avoid;
      box-shadow: 0 1px 3px rgba(0,0,0,0.03);
      position: relative;
    }

    .card-img-wrapper {
      width: 100%;
      height: 100px;
      background: #f8fafc;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
    }

    .card-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .card-img-placeholder {
      font-size: 8pt;
      color: #94a3b8;
      text-align: center;
      padding: 8px;
    }

    .card-code {
      font-size: 8pt;
      font-weight: 700;
      color: #4338ca;
      background: #e0e7ff;
      padding: 2px 6px;
      border-radius: 4px;
      display: inline-block;
      margin-bottom: 4px;
      max-width: 100%;
      word-break: break-all;
    }

    .card-title {
      font-size: 10pt;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      margin-bottom: 6px;
      height: 2.5em;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .card-info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 8.5pt;
      color: #475569;
      padding: 3px 0;
      border-top: 1px dashed #f1f5f9;
    }

    .card-stock-val {
      font-weight: 800;
      font-size: 9.5pt;
    }

    .stock-normal { color: #166534; }
    .stock-low { color: #ca8a04; }
    .stock-out { color: #dc2626; }

    .card-location {
      font-size: 8pt;
      color: #64748b;
      margin-top: 4px;
      background: #f8fafc;
      padding: 3px 6px;
      border-radius: 4px;
      border: 1px solid #f1f5f9;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Page Footer */
    .running-footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      margin-top: 20px;
      font-size: 8pt;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
      page-break-inside: avoid;
    }
  </style>
</head>
<body>

  <div class="export-container">
    <!-- COVER PAGE (LIGHT & INK-SAVING WITH BINDING MARGIN) -->
    <div class="cover-page">
      <div class="cover-top-bar"></div>
      <div class="cover-binding-guide"></div>

      <div class="cover-header">
        <span class="cover-badge">🏫 ระบบบริหารจัดการสโตร์หอพัก</span>
        <h1 class="cover-title">แคตตาล็อกวัสดุและอุปกรณ์<br>จำแนกตามหมวดหมู่</h1>
        <p class="cover-subtitle">Material & Equipment Catalog - Dormitory Store Management</p>
      </div>

      <div class="cover-body">
        <div class="cover-stats-grid">
          <div class="cover-stat-card stat-indigo">
            <div class="cover-stat-val">${activeCategories.length}</div>
            <div class="cover-stat-lbl">หมวดหมู่ในเอกสาร</div>
          </div>
          <div class="cover-stat-card stat-sky">
            <div class="cover-stat-val">${exportProductsList.length}</div>
            <div class="cover-stat-lbl">รายการพิมพ์รวม</div>
          </div>
          <div class="cover-stat-card stat-emerald">
            <div class="cover-stat-val">${exportTotalUnits.toLocaleString()}</div>
            <div class="cover-stat-lbl">จำนวนชิ้นรวมในเอกสาร</div>
          </div>
        </div>

        <table class="cover-meta-table">
          <tr>
            <td class="cover-meta-label">📅 วันที่ออกเอกสาร:</td>
            <td class="cover-meta-value">${todayFormatted}</td>
          </tr>
          <tr>
            <td class="cover-meta-label">👤 ผู้จัดทำ / ตรวจสอบ:</td>
            <td class="cover-meta-value">${currentUser.fullName} (${currentUser.role})</td>
          </tr>
          <tr>
            <td class="cover-meta-label">🎯 ขอบเขตรายการที่พิมพ์:</td>
            <td class="cover-meta-value" style="color: #4f46e5; font-weight: 800;">${printScopeDesc}</td>
          </tr>
          <tr>
            <td class="cover-meta-label">⚠️ พัสดุจุดเตือนเบิกเพิ่ม:</td>
            <td class="cover-meta-value" style="color: #d97706;">${exportLowStock.length} รายการ</td>
          </tr>
          <tr>
            <td class="cover-meta-label">🚫 พัสดุหมดคลัง:</td>
            <td class="cover-meta-value" style="color: #dc2626;">${exportOutOfStock.length} รายการ</td>
          </tr>
          <tr>
            <td class="cover-meta-label">📐 รูปแบบพิมพ์เอกสาร:</td>
            <td class="cover-meta-value">A4 Portrait (ประหยัดหมึกพิมพ์ / โทนสว่างสดใส)</td>
          </tr>
          <tr>
            <td class="cover-meta-label">📌 การจัดเล่ม:</td>
            <td class="cover-meta-value" style="color: #4f46e5;">เว้นขอบซ้ายมือ (22mm - 25mm) สำหรับเข้าเล่มและเจาะรู</td>
          </tr>
        </table>
      </div>

      <div class="cover-footer">
        <div>เอกสารแคตตาล็อกอย่างเป็นทางการ - ระบบสโตร์หอพัก</div>
        <div>หน้า 1 จากสารบัญ</div>
      </div>
    </div>

    <!-- MAIN CATALOG CONTENT PAGES -->
    <div class="catalog-page">
      <div class="running-header">
        <span class="running-header-title">📋 แคตตาล็อกวัสดุและอุปกรณ์สโตร์หอพัก</span>
        <span>วันที่ออกเอกสาร: ${todayFormatted}</span>
      </div>

      <!-- SUMMARY INDEX TABLE -->
      <div class="summary-section">
        <div class="summary-title">📁 สารบัญและสรุปพัสดุจำแนกตามหมวดหมู่</div>
        <table class="toc-table">
          <thead>
            <tr>
              <th style="width: 45%;">ชื่อหมวดหมู่</th>
              <th style="width: 25%; text-align: center;">จำนวนรายการ</th>
              <th style="width: 30%; text-align: right;">จำนวนชิ้นรวม</th>
            </tr>
          </thead>
          <tbody>
            ${activeCategories.map(cat => {
              const catProds = exportGrouped[cat];
              const catUnits = catProds.reduce((sum, p) => sum + (p.quantity || 0), 0);
              return `
                <tr>
                  <td><strong>${cat}</strong></td>
                  <td style="text-align: center;">${catProds.length} รายการ</td>
                  <td style="text-align: right;">${catUnits.toLocaleString()} หน่วย</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <!-- CATEGORY SECTIONS -->
      ${activeCategories.map(catName => {
        const catProducts = exportGrouped[catName];
        return `
          <div class="category-block">
            <div class="category-header">
              <span>🏷️ ${catName}</span>
              <span class="category-count-tag">${catProducts.length} รายการ</span>
            </div>

            <div class="products-grid">
              ${catProducts.map(p => {
                const isLow = p.quantity <= p.minStock && p.quantity > 0;
                const isOut = p.quantity === 0;
                let stockClass = 'stock-normal';
                let stockStatusTxt = 'ปกติ';
                if (isLow) { stockClass = 'stock-low'; stockStatusTxt = 'เตือนเบิกเพิ่ม'; }
                if (isOut) { stockClass = 'stock-out'; stockStatusTxt = 'หมดคลัง'; }

                return `
                  <div class="product-card">
                    <div>
                      <div class="card-img-wrapper">
                        ${p.imageUrl ? `<img src="${p.imageUrl}" alt="${p.name}" class="card-img" onerror="this.onerror=null; this.parentNode.innerHTML='<div class=\\'card-img-placeholder\\'>📦 ไม่มีรูปพัสดุ</div>';" />` : `<div class="card-img-placeholder">📦 ไม่มีรูปพัสดุ</div>`}
                      </div>
                      <span class="card-code">${p.code}</span>
                      <div class="card-title" title="${p.name}">${p.name}</div>
                    </div>

                    <div>
                      <div class="card-info-row">
                        <span>คงเหลือ:</span>
                        <span class="card-stock-val ${stockClass}">${p.quantity} ${p.unit} (${stockStatusTxt})</span>
                      </div>
                      <div class="card-info-row">
                        <span>เกณฑ์ขั้นต่ำ:</span>
                        <span>${p.minStock} ${p.unit}</span>
                      </div>
                      <div class="card-location" title="สถานที่เก็บ">
                        🏢 ${p.building || 'อาคารพัสดุ'} | 📍 ${p.location || 'ไม่ระบุจุด'}
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}

      <div class="running-footer">
        <div>จัดพิมพ์โดยระบบบริหารจัดการสโตร์หอพัก</div>
        <div>ผู้ออกเอกสาร: ${currentUser.fullName}</div>
      </div>
    </div>
  </div>

</body>
</html>`;

    return htmlContent;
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
  const handleDownloadHtml = () => {
    if (!checkSelectionBeforePrint()) return;
    const htmlString = generateStandaloneHtmlCatalog();
    const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Catalog_Material_A4_${new Date().toISOString().slice(0, 10)}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Print Action Handler
  const handlePrint = () => {
    if (!checkSelectionBeforePrint()) return;
    const htmlString = generateStandaloneHtmlCatalog();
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

  const handleOpenPreviewModal = () => {
    if (!checkSelectionBeforePrint()) return;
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

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาตามรหัส, ชื่อพัสดุ, อาคาร หรือสถานที่เก็บ..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Stock Filter */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-full md:w-auto overflow-x-auto shrink-0">
            <button
              onClick={() => setStockFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                stockFilter === 'ALL' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทั้งหมด ({products.length})
            </button>
            <button
              onClick={() => setStockFilter('IN_STOCK')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                stockFilter === 'IN_STOCK' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              มีในสต็อก ({products.filter(p => p.quantity > 0).length})
            </button>
            <button
              onClick={() => setStockFilter('LOW_STOCK')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                stockFilter === 'LOW_STOCK' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ใกล้หมด ({lowStockProducts.length})
            </button>
            <button
              onClick={() => setStockFilter('OUT_OF_STOCK')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                stockFilter === 'OUT_OF_STOCK' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              หมดคลัง ({outOfStockProducts.length})
            </button>
          </div>
        </div>

        {/* Category Horizontal Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> หมวดหมู่:
          </span>
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ทุกหมวดหมู่ ({products.length})
          </button>

          {categoriesList.map(cat => {
            const count = products.filter(p => p.category === cat).length;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* CATALOG GRID SECTIONS BY CATEGORY */}
      <div className="space-y-8">
        {Object.keys(groupedProducts).map(catName => {
          const catItems = groupedProducts[catName];
          if (catItems.length === 0) return null;

          const catObj = categories.find(c => c.name === catName);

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

              {/* Items Grid Layout */}
              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {catItems.map((product) => {
                  const isLow = product.quantity <= product.minStock && product.quantity > 0;
                  const isOut = product.quantity === 0;
                  const isSelectedForPrint = selectedProductCodes.has(product.code);

                  return (
                    <div
                      key={product.code}
                      onClick={() => {
                        if (printScope === 'SELECTED_ITEMS') {
                          toggleProductForPrint(product.code);
                        }
                      }}
                      className={`group relative rounded-xl border transition-all duration-200 p-3.5 flex flex-col justify-between ${
                        printScope === 'SELECTED_ITEMS' ? 'cursor-pointer' : ''
                      } ${
                        printScope === 'SELECTED_ITEMS' && !isSelectedForPrint
                          ? 'bg-slate-50/40 border-slate-200/60 opacity-60 hover:opacity-100'
                          : isSelectedForPrint && printScope === 'SELECTED_ITEMS'
                          ? 'bg-indigo-50/30 border-indigo-400 shadow-md ring-2 ring-indigo-500/20'
                          : 'bg-slate-50/50 hover:bg-white border-slate-200/80 hover:border-indigo-300 hover:shadow-md'
                      }`}
                    >
                      <div>
                        {/* Material Image Frame */}
                        <div className="relative w-full aspect-4/3 bg-slate-100 rounded-lg overflow-hidden border border-slate-200/60 mb-3 group-hover:shadow-xs transition-all">
                          {/* Selection Checkbox for Printing */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleProductForPrint(product.code);
                            }}
                            className={`absolute top-2 left-2 z-10 p-1.5 rounded-lg backdrop-blur-xs transition-all cursor-pointer flex items-center gap-1 font-bold text-[10px] ${
                              isSelectedForPrint
                                ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-300'
                                : 'bg-slate-900/70 hover:bg-slate-900 text-slate-200 border border-white/20 opacity-80 group-hover:opacity-100'
                            }`}
                            title={isSelectedForPrint ? "ยกเลิกเลือกพิมพ์" : "เลือกพิมพ์รายการนี้"}
                          >
                            {isSelectedForPrint ? (
                              <CheckSquare className="h-3.5 w-3.5 text-white shrink-0" />
                            ) : (
                              <Square className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                            )}
                            <span>{isSelectedForPrint ? 'เลือกพิมพ์' : 'ไม่พิมพ์'}</span>
                          </button>
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                // Fallback icon if image fails
                                (e.target as HTMLElement).style.display = 'none';
                                e.currentTarget.parentElement?.classList.add('flex', 'items-center', 'justify-center');
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                              <Package className="h-8 w-8 stroke-1 text-slate-300 mb-1" />
                              <span className="text-[10px]">ไม่มีรูปภาพ</span>
                            </div>
                          )}

                          {/* Quick Lightbox Preview Button */}
                          {product.imageUrl && (
                            <button
                              onClick={() => setPreviewImage({ url: product.imageUrl!, title: product.name, code: product.code })}
                              className="absolute top-2 right-2 p-1.5 bg-slate-900/60 hover:bg-slate-900 text-white rounded-lg backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                              title="ดูรูปภาพขนาดใหญ่"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Stock Status Tag */}
                          <div className="absolute bottom-2 left-2">
                            {isOut ? (
                              <span className="px-2 py-0.5 bg-rose-600 text-white text-[9px] font-extrabold rounded-md shadow-xs">
                                หมดคลัง
                              </span>
                            ) : isLow ? (
                              <span className="px-2 py-0.5 bg-amber-500 text-white text-[9px] font-extrabold rounded-md shadow-xs flex items-center gap-1">
                                <AlertTriangle className="h-2.5 w-2.5" /> ใกล้หมด
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-emerald-600 text-white text-[9px] font-extrabold rounded-md shadow-xs">
                                ปกติ
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Code & Category Tag */}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 font-mono text-[10px] font-bold rounded">
                            {product.code}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 truncate">
                            {product.category}
                          </span>
                        </div>

                        {/* Product Title */}
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2 mb-3 group-hover:text-indigo-600 transition-colors">
                          {product.name}
                        </h4>
                      </div>

                      {/* Card Details Bottom */}
                      <div className="space-y-2 pt-2 border-t border-slate-200/60 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">คงเหลือในสต็อก:</span>
                          <span className={`font-extrabold ${isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'}`}>
                            {product.quantity} {product.unit}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-slate-500 text-[10px]">
                          <span>เกณฑ์ขั้นต่ำ:</span>
                          <span>{product.minStock} {product.unit}</span>
                        </div>

                        {(product.building || product.location) && (
                          <div className="p-1.5 bg-slate-100 rounded-lg text-[10px] text-slate-600 flex items-center gap-1.5 truncate">
                            <Building className="h-3 w-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {product.building || 'อาคาร'} {product.location ? `/ ${product.location}` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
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

      {/* IN-APP A4 PRINT PREVIEW MODAL */}
      {isPreviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base">ตัวอย่างแคตตาล็อก A4 Portrait</h3>
                  <p className="text-[10px] text-slate-400">ขนาด 210mm x 297mm พิมพ์แบบ 3 คอลัมน์ กริด</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" /> สั่งพิมพ์ A4
                </button>
                <button
                  onClick={handleDownloadHtml}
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
                srcDoc={generateStandaloneHtmlCatalog()}
                className="w-full max-w-[210mm] min-h-[297mm] bg-white shadow-2xl border border-slate-300 rounded-sm"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
