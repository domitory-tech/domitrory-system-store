import { Product, User } from '../types';

export interface CatalogHtmlOptions {
  exportProductsList: Product[];
  allProducts: Product[];
  categoriesList: string[];
  currentUser: User;
  printScope: 'ALL' | 'SELECTED_CATEGORIES' | 'SELECTED_ITEMS';
  viewMode: 'GRID' | 'LIST';
  todayFormatted: string;
}

export function generateStandaloneHtmlCatalog(options: CatalogHtmlOptions): string {
  const {
    exportProductsList,
    allProducts,
    categoriesList,
    currentUser,
    printScope,
    viewMode,
    todayFormatted
  } = options;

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
  const exportNormalStock = exportProductsList.filter(p => p.quantity > p.minStock);

  let printScopeDesc = `พิมพ์พัสดุทุกหมวดหมู่ (${allProducts.length} รายการ)`;
  if (printScope === 'SELECTED_CATEGORIES') {
    printScopeDesc = `พิมพ์เฉพาะ ${activeCategories.length} หมวดหมู่ที่เลือก (${exportProductsList.length} รายการ)`;
  } else if (printScope === 'SELECTED_ITEMS') {
    printScopeDesc = `พิมพ์เฉพาะรายการที่ระบุ (${exportProductsList.length} จาก ${allProducts.length} รายการ)`;
  }

  const docTitle = viewMode === 'GRID'
    ? 'แคตตาล็อกวัสดุและอุปกรณ์สโตร์หอพัก (A4 Catalog พร้อมรูปภาพ)'
    : 'บัญชีรายการพัสดุและตรวจนับสต็อกสโตร์หอพัก (A4 Checklist พร้อมรูปภาพ)';

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>${docTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@300;400;500;600;700;800&display=swap');
    
    @page {
      size: A4 portrait;
      margin: 10mm 10mm 12mm 20mm; /* เว้นขอบซ้าย 20mm สำหรับเจาะรู/เย็บเล่ม */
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
      font-size: 9.5pt;
      line-height: 1.35;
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
      .page-break {
        page-break-after: always;
        break-after: page;
      }
      .category-page {
        page-break-before: always;
        break-before: page;
      }
    }

    /* Page Break Utilities */
    .page-break-after {
      page-break-after: always;
      break-after: page;
    }

    .page-break-before {
      page-break-before: always;
      break-before: page;
    }

    .avoid-break {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    /* =========================================================================
       PAGE 1: บัญชีรายการพัสดุและตรวจนับสต็อก (COVER / AUDIT OVERVIEW)
       ========================================================================= */
    .page-1-audit {
      min-height: 272mm;
      max-height: 275mm;
      padding: 14mm 14mm 12mm 20mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #ffffff;
      position: relative;
      page-break-after: always;
      break-after: page;
      border-left: 6px solid #4f46e5;
    }

    .top-color-bar {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      background: linear-gradient(90deg, #4f46e5 0%, #06b6d4 33%, #10b981 66%, #f59e0b 100%);
    }

    .binding-guide-line {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 17mm;
      width: 1px;
      border-left: 1px dashed #e2e8f0;
      opacity: 0.7;
      pointer-events: none;
    }

    .audit-header {
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 12px;
    }

    .audit-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #e0e7ff;
      border: 1px solid #c7d2fe;
      color: #3730a3;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 9pt;
      font-weight: 700;
      margin-bottom: 8px;
    }

    .audit-title {
      font-size: 22pt;
      font-weight: 800;
      line-height: 1.2;
      margin: 4px 0 6px 0;
      color: #0f172a;
      letter-spacing: -0.3px;
    }

    .audit-subtitle {
      font-size: 10.5pt;
      color: #4f46e5;
      font-weight: 600;
      margin: 0;
      border-left: 4px solid #6366f1;
      padding-left: 10px;
    }

    .audit-body {
      margin: 14px 0;
    }

    .audit-stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 14px;
    }

    .audit-stat-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 8px;
      text-align: center;
    }

    .audit-stat-card.stat-indigo { border-top: 3px solid #4f46e5; }
    .audit-stat-card.stat-sky { border-top: 3px solid #0284c7; }
    .audit-stat-card.stat-emerald { border-top: 3px solid #10b981; }
    .audit-stat-card.stat-amber { border-top: 3px solid #f59e0b; }

    .audit-stat-val {
      font-size: 18pt;
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 2px;
    }

    .stat-indigo .audit-stat-val { color: #4338ca; }
    .stat-sky .audit-stat-val { color: #0284c7; }
    .stat-emerald .audit-stat-val { color: #059669; }
    .stat-amber .audit-stat-val { color: #d97706; }

    .audit-stat-lbl {
      font-size: 8pt;
      color: #475569;
      font-weight: 600;
    }

    .audit-meta-table {
      width: 100%;
      border-collapse: collapse;
      background: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid #cbd5e1;
      margin-bottom: 14px;
    }

    .audit-meta-table td {
      padding: 7px 12px;
      font-size: 9pt;
      border-bottom: 1px solid #f1f5f9;
    }

    .audit-meta-table tr:nth-child(even) {
      background-color: #fafafa;
    }

    .audit-meta-table tr:last-child td {
      border-bottom: none;
    }

    .audit-meta-label {
      color: #475569;
      font-weight: 600;
      width: 32%;
    }

    .audit-meta-value {
      color: #0f172a;
      font-weight: 700;
    }

    .page-1-info-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      padding: 12px 14px;
      font-size: 8.5pt;
      color: #334155;
    }

    .page-1-info-title {
      font-size: 9pt;
      font-weight: 700;
      color: #1e293b;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .page-footer {
      border-top: 1.5px solid #e2e8f0;
      padding-top: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 8pt;
      color: #64748b;
    }

    /* =========================================================================
       PAGE 2: สรุปจำนวนรายการพัสดุตามหมวดหมู่ (CATEGORY SUMMARY / TOC)
       ========================================================================= */
    .page-2-summary {
      min-height: 272mm;
      max-height: 275mm;
      padding: 12mm 14mm 12mm 20mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #ffffff;
      position: relative;
      page-break-after: always;
      break-after: page;
    }

    .running-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #cbd5e1;
      padding-bottom: 5px;
      margin-bottom: 10px;
      font-size: 8pt;
      color: #64748b;
    }

    .running-header-title {
      font-weight: 700;
      color: #1e293b;
    }

    .summary-box {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 12px;
    }

    .summary-header-bar {
      background: #1e293b;
      color: #ffffff;
      padding: 8px 12px;
      font-size: 10pt;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .summary-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.5pt;
    }

    .summary-table th {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      text-align: left;
      padding: 7px 10px;
      border-bottom: 1.5px solid #cbd5e1;
      border-right: 1px solid #e2e8f0;
    }

    .summary-table td {
      padding: 6px 10px;
      border-bottom: 1px solid #e2e8f0;
      border-right: 1px solid #f1f5f9;
      vertical-align: middle;
    }

    .summary-table tr:nth-child(even) {
      background-color: #f8fafc;
    }

    .summary-table tr:last-child td {
      border-bottom: none;
    }

    .summary-info-note {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 8pt;
      color: #1e40af;
      margin-top: 8px;
    }

    /* =========================================================================
       PAGE 3+: แยกพิมพ์หมวดอุปกรณ์อยู่คนละหน้า (PER CATEGORY WITH REPEATED HEADERS)
       ========================================================================= */
    .category-page-container {
      min-height: 272mm;
      max-height: 275mm;
      padding: 10mm 12mm 10mm 20mm;
      page-break-before: always;
      break-before: page;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      background: #ffffff;
      box-sizing: border-box;
    }

    .cat-title-banner {
      background: linear-gradient(90deg, #1e293b 0%, #312e81 100%);
      color: #ffffff;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 10pt;
      font-weight: 700;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      page-break-after: avoid;
      break-after: avoid;
    }

    .cat-badge-count {
      background: rgba(255, 255, 255, 0.2);
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 8pt;
      font-weight: 600;
    }

    /* =========================================================================
       COMPACT GRID VIEW (4 ROWS PER 1 A4 PAGE = 12 CARDS PER PAGE)
       ========================================================================= */
    .products-grid-4rows {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(4, 1fr);
      gap: 5px 7px;
      margin-bottom: 4px;
      flex: 1;
    }

    .product-card-compact {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 4px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-inside: avoid;
      break-inside: avoid;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
      height: 55mm; /* 4 rows fit inside ~238mm grid area */
      max-height: 56mm;
      box-sizing: border-box;
      overflow: hidden;
    }

    /* Full width vertically expanded cropped image container */
    .card-img-wrapper-compact {
      width: 100%;
      height: 29.5mm;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 2px;
      flex-shrink: 0;
    }

    .card-img-compact {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      display: block;
    }

    .card-img-placeholder-compact {
      font-size: 8pt;
      color: #94a3b8;
      font-weight: 600;
      text-align: center;
      line-height: 1.2;
    }

    /* Bottom Information Block: Code, Location, Name, and Stock Info tightly grouped together */
    .card-bottom-content {
      display: flex;
      flex-direction: column;
      gap: 1px;
      margin-top: auto;
      min-width: 0;
    }

    .card-meta-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2px;
      margin-bottom: 1px;
    }

    .card-code-compact {
      display: inline-block;
      background: #e0e7ff;
      color: #3730a3;
      border: 1px solid #c7d2fe;
      padding: 0.5px 3px;
      border-radius: 3px;
      font-family: monospace;
      font-size: 6.8pt;
      font-weight: 700;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .card-location-badge {
      font-size: 6.2pt;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      background: #f8fafc;
      padding: 0.5px 3px;
      border-radius: 3px;
      border: 1px solid #f1f5f9;
      max-width: 60%;
    }

    .card-title-compact {
      font-size: 7.8pt;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.15;
      height: 2.3em;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      margin-bottom: 1px;
    }

    .card-footer-compact {
      border-top: 1px dashed #e2e8f0;
      padding-top: 1.5px;
      margin-top: 1px;
    }

    .card-info-row-compact {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 7.2pt;
      color: #475569;
      line-height: 1.15;
      padding: 0.5px 0;
    }

    .card-stock-val {
      font-weight: 700;
    }

    .stock-normal { color: #059669; }
    .stock-low { color: #d97706; }
    .stock-out { color: #dc2626; }

    /* =========================================================================
       LIST VIEW (TABLE WITH PRODUCT IMAGES & REPEATED THEAD)
       ========================================================================= */
    .cat-inventory-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 2px;
      margin-bottom: 8px;
      font-size: 8pt;
      background: #ffffff;
      border: 1px solid #cbd5e1;
    }

    .cat-inventory-table thead {
      display: table-header-group;
    }

    .cat-inventory-table tfoot {
      display: table-footer-group;
    }

    .cat-inventory-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .cat-repeat-header-row th {
      background: #1e293b !important;
      color: #ffffff !important;
      font-size: 9.5pt;
      font-weight: 700;
      padding: 5px 8px;
      text-align: left;
      border: 1px solid #1e293b;
    }

    .cat-col-header-row th {
      background: #f1f5f9;
      color: #1e293b;
      font-weight: 700;
      padding: 5px 6px;
      border: 1px solid #cbd5e1;
      text-align: left;
      font-size: 7.5pt;
    }

    .cat-inventory-table td {
      padding: 4px 6px;
      border: 1px solid #cbd5e1;
      vertical-align: middle;
    }

    .cat-inventory-table tr:nth-child(even) td {
      background-color: #f8fafc;
    }

    .table-thumb-wrapper {
      width: 38px;
      height: 38px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto;
    }

    .table-thumb-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .table-thumb-empty {
      font-size: 11pt;
      color: #94a3b8;
      line-height: 1;
    }

    .badge-status {
      display: inline-block;
      padding: 1px 5px;
      border-radius: 3px;
      font-size: 7pt;
      font-weight: 700;
      text-align: center;
    }

    .badge-status-normal { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
    .badge-status-low { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .badge-status-out { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }

    .cat-subtotal-row td {
      background: #f1f5f9 !important;
      font-weight: 700;
      color: #1e293b;
      border-top: 1.5px solid #94a3b8;
    }
  </style>
</head>
<body>

  <div class="export-container">
    
    <!-- =======================================================================
         1. หน้าที่ 1: บัญชีรายการพัสดุและตรวจนับสต็อก (1 หน้าพอดี - ไม่มีช่องลงชื่อ)
         ======================================================================= -->
    <div class="page-1-audit">
      <div class="top-color-bar"></div>
      <div class="binding-guide-line"></div>

      <div>
        <!-- Cover Header -->
        <div class="audit-header">
          <div class="audit-badge">
            🏢 สโตร์หอพักนักศึกษา | เอกสารควบคุมพัสดุคงคลัง
          </div>
          <h1 class="audit-title">
            บัญชีรายการพัสดุและตรวจนับสต็อก
          </h1>
          <p class="audit-subtitle">
            สมุดบัญชีคุมยอดพัสดุคงคลังและแบบฟอร์มตรวจนับสต็อกประจำงวด
          </p>
        </div>

        <!-- Stats & Meta Info -->
        <div class="audit-body">
          <div class="audit-stats-grid">
            <div class="audit-stat-card stat-indigo">
              <div class="audit-stat-val">${activeCategories.length}</div>
              <div class="audit-stat-lbl">หมวดหมู่อุปกรณ์</div>
            </div>
            <div class="audit-stat-card stat-sky">
              <div class="audit-stat-val">${exportProductsList.length}</div>
              <div class="audit-stat-lbl">รายการพัสดุทั้งหมด</div>
            </div>
            <div class="audit-stat-card stat-emerald">
              <div class="audit-stat-val">${exportTotalUnits.toLocaleString()}</div>
              <div class="audit-stat-lbl">ยอดคงเหลือรวม</div>
            </div>
            <div class="audit-stat-card stat-amber">
              <div class="audit-stat-val">${exportLowStock.length + exportOutOfStock.length}</div>
              <div class="audit-stat-lbl">เตือน/หมดคลัง</div>
            </div>
          </div>

          <table class="audit-meta-table">
            <tr>
              <td class="audit-meta-label">📅 วันที่ออกเอกสาร:</td>
              <td class="audit-meta-value">${todayFormatted}</td>
            </tr>
            <tr>
              <td class="audit-meta-label">👤 ผู้รับผิดชอบ / ผู้ออกเอกสาร:</td>
              <td class="audit-meta-value">${currentUser.fullName || 'เจ้าหน้าที่สโตร์'} (${currentUser.role})</td>
            </tr>
            <tr>
              <td class="audit-meta-label">🏢 หน่วยงาน / สถานที่:</td>
              <td class="audit-meta-value">งานบริหารจัดการหอพักนักศึกษา</td>
            </tr>
            <tr>
              <td class="audit-meta-label">📐 ขนาดและการจัดรูปเล่ม:</td>
              <td class="audit-meta-value">A4 Portrait (เว้นระยะขอบซ้าย 20mm สำหรับเย็บเล่ม/เจาะรู)</td>
            </tr>
            <tr>
              <td class="audit-meta-label">🔍 ขอบเขตการจัดพิมพ์:</td>
              <td class="audit-meta-value">${printScopeDesc}</td>
            </tr>
            <tr>
              <td class="audit-meta-label">📊 สถานะพัสดุปกติ / เฝ้าระวัง:</td>
              <td class="audit-meta-value">
                <span style="color: #059669;">ปกติ: ${exportNormalStock.length} รายการ</span> &nbsp;|&nbsp; 
                <span style="color: #d97706;">ใกล้หมด: ${exportLowStock.length} รายการ</span> &nbsp;|&nbsp; 
                <span style="color: #dc2626;">หมดคลัง: ${exportOutOfStock.length} รายการ</span>
              </td>
            </tr>
          </table>

          <div class="page-1-info-box">
            <div class="page-1-info-title">
              📋 บันทึกและข้อกำหนดการใช้งานเอกสารควบคุมพัสดุ
            </div>
            <p style="margin: 0 0 6px 0; line-height: 1.5;">
              เอกสารฉบับนี้ใช้เป็นหลักฐานและแคตตาล็อกอ้างอิงพัสดุคงคลังสโตร์หอพัก โดยจัดหมวดหมู่อุปกรณ์แยกหน้าอย่างเป็นระบบ พร้อมภาพถ่ายวัสดุเพื่อความสะดวกในการระบุตัวตน ตรวจนับสต็อก และควบคุมยอดเบิกจ่าย
            </p>
            <div style="font-size: 8pt; color: #64748b; line-height: 1.4;">
              • <strong>หน้า 2:</strong> ตารางสรุปจำนวนรายการและยอดคงเหลือรวมตามหมวดหมู่อุปกรณ์<br/>
              • <strong>หน้า 3 เป็นต้นไป:</strong> บัญชีรายการและภาพถ่ายพัสดุแยกตามหมวดหมู่อุปกรณ์ (พิมพ์ซ้ำชื่อหมวดอัตโนมัติ)
            </div>
          </div>
        </div>
      </div>

      <!-- Page 1 Footer -->
      <div class="page-footer">
        <div>ระบบบริหารจัดการพัสดุและสต็อกสโตร์หอพัก</div>
        <div>หน้า 1 (บัญชีรายการพัสดุและตรวจนับสต็อก)</div>
      </div>
    </div>


    <!-- =======================================================================
         2. หน้าที่ 2: สรุปจำนวนรายการพัสดุตามหมวดหมู่ (1 หน้าพอดี)
         ======================================================================= -->
    <div class="page-2-summary">
      <div>
        <div class="running-header">
          <div class="running-header-title">
            🏢 สรุปบัญชีคุมยอดพัสดุตามหมวดหมู่อุปกรณ์ | หอพักนักศึกษา
          </div>
          <div>วันที่: ${todayFormatted}</div>
        </div>

        <div class="summary-box">
          <div class="summary-header-bar">
            <span>📑 สรุปจำนวนรายการพัสดุตามหมวดหมู่</span>
            <span style="font-size: 8.5pt; font-weight: 600; background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 12px;">
              ทั้งหมด ${activeCategories.length} หมวดหมู่
            </span>
          </div>

          <table class="summary-table">
            <thead>
              <tr>
                <th style="width: 45px; text-align: center;">ลำดับ</th>
                <th>ชื่อหมวดหมู่อุปกรณ์</th>
                <th style="width: 110px; text-align: center;">จำนวนรายการ</th>
                <th style="width: 120px; text-align: right;">ยอดคงเหลือรวม</th>
                <th style="width: 120px; text-align: center;">สถานะสต็อก</th>
              </tr>
            </thead>
            <tbody>
              ${activeCategories.map((catName, idx) => {
                const catItems = exportGrouped[catName];
                const catUnits = catItems.reduce((sum, p) => sum + (p.quantity || 0), 0);
                const catLow = catItems.filter(p => p.quantity <= p.minStock && p.quantity > 0).length;
                const catOut = catItems.filter(p => p.quantity === 0).length;
                
                let statusBadge = `<span style="color: #059669; font-weight: 700; font-size: 7.5pt;">✓ ปกติ</span>`;
                if (catOut > 0) {
                  statusBadge = `<span style="color: #dc2626; font-weight: 700; font-size: 7.5pt;">หมด ${catOut} รายการ</span>`;
                } else if (catLow > 0) {
                  statusBadge = `<span style="color: #d97706; font-weight: 700; font-size: 7.5pt;">เตือน ${catLow} รายการ</span>`;
                }

                return `
                  <tr>
                    <td style="text-align: center; color: #64748b; font-weight: 600;">${idx + 1}</td>
                    <td style="font-weight: 700; color: #1e293b;">🏷️ ${catName}</td>
                    <td style="text-align: center; font-weight: 700; color: #4338ca;">${catItems.length} รายการ</td>
                    <td style="text-align: right; font-weight: 700; color: #0f172a;">${catUnits.toLocaleString()}</td>
                    <td style="text-align: center;">${statusBadge}</td>
                  </tr>
                `;
              }).join('')}
              <tr style="background: #f1f5f9; font-weight: 800; border-top: 2px solid #94a3b8;">
                <td colspan="2" style="text-align: right; padding-right: 15px; font-size: 9pt; color: #0f172a;">รวมทุกหมวดหมู่อุปกรณ์ทั้งสิ้น:</td>
                <td style="text-align: center; color: #4338ca; font-size: 9pt;">${exportProductsList.length} รายการ</td>
                <td style="text-align: right; color: #059669; font-size: 9pt;">${exportTotalUnits.toLocaleString()}</td>
                <td style="text-align: center; font-size: 7.5pt; color: #475569;">${activeCategories.length} หมวด</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="summary-info-note">
          <strong>📌 คำชี้แจงการตรวจนับพัสดุและจัดเก็บเอกสาร:</strong>
          <ul style="margin: 3px 0 0 0; padding-left: 18px; line-height: 1.45;">
            <li>เอกสารในหน้าที่ 3 เป็นต้นไปจะแยกพิมพ์หมวดหมู่อุปกรณ์อยู่คนละหน้า พร้อมภาพถ่ายวัสดุเพื่อความสะดวกในการตรวจนับ</li>
            <li>โหมดการ์ดกริด (Grid): จัดพิมพ์แบบ 4 แถวต่อ 1 หน้า (หน้าละ 12 รายการ) พร้อมพิมพ์ซ้ำชื่อหมวดทุกหน้าที่ขึ้นหน้าใหม่</li>
            <li>โหมดตาราง (List): จัดพิมพ์พร้อมภาพถ่ายและหัวตาราง/ชื่อหมวดหมู่ที่พิมพ์ซ้ำทุกหน้าอัตโนมัติ</li>
          </ul>
        </div>
      </div>

      <!-- Page 2 Footer -->
      <div class="page-footer">
        <div>ระบบบริหารจัดการพัสดุและสต็อกสโตร์หอพัก</div>
        <div>หน้า 2 (สรุปจำนวนรายการพัสดุตามหมวดหมู่)</div>
      </div>
    </div>


    <!-- =======================================================================
         3. หน้าที่ 3 เป็นต้นไป: แยกพิมพ์หมวดอุปกรณ์อยู่คนละหน้า
         - โหมดกริด: ย่อขนาดการ์ดให้พิมพ์ 4 แถวต่อ 1 หน้า (12 รายการ/หน้า) และพิมพ์ซ้ำชื่อหมวดทุกหน้า
         - โหมดตาราง: พิมพ์ซ้ำ thead และชื่อหมวดหมู่อัตโนมัติ
         ======================================================================= -->
    ${activeCategories.map((catName, catIdx) => {
      const catProducts = exportGrouped[catName];
      const catUnits = catProducts.reduce((sum, p) => sum + (p.quantity || 0), 0);

      if (viewMode === 'GRID') {
        // Chunk catProducts into batches of 12 items (4 rows x 3 cols)
        const chunkSize = 12;
        const totalCatPages = Math.ceil(catProducts.length / chunkSize) || 1;
        const chunks: Product[][] = [];
        for (let i = 0; i < catProducts.length; i += chunkSize) {
          chunks.push(catProducts.slice(i, i + chunkSize));
        }

        return chunks.map((chunkItems, pageIdx) => {
          const pageNum = pageIdx + 1;
          const pageSubTitle = totalCatPages > 1 ? ` (หน้า ${pageNum}/${totalCatPages}${pageNum > 1 ? ' - ต่อ' : ''})` : '';

          return `
            <div class="category-page-container">
              <div>
                <!-- Running Header on Each Category Page -->
                <div class="running-header">
                  <div class="running-header-title">
                    🏷️ ${catName} | แคตตาล็อกวัสดุและอุปกรณ์สโตร์หอพัก${pageSubTitle}
                  </div>
                  <div>หมวดที่ ${catIdx + 1}/${activeCategories.length} | ${todayFormatted}</div>
                </div>

                <!-- Category Banner: Repeated on every page of this category -->
                <div class="cat-title-banner">
                  <span>🏷️ หมวดหมู่อุปกรณ์: ${catName}${pageSubTitle}</span>
                  <span class="cat-badge-count">
                    ${catProducts.length} รายการ (แสดง ${pageIdx * chunkSize + 1} - ${Math.min((pageIdx + 1) * chunkSize, catProducts.length)})
                  </span>
                </div>

                <!-- 4 Rows x 3 Cols Grid (Total 12 Cards per Page) -->
                <div class="products-grid-4rows">
                  ${chunkItems.map(p => {
                    const isLow = p.quantity <= p.minStock && p.quantity > 0;
                    const isOut = p.quantity === 0;
                    let stockClass = 'stock-normal';
                    let stockStatusTxt = 'ปกติ';
                    if (isLow) { stockClass = 'stock-low'; stockStatusTxt = 'เตือนเบิก'; }
                    if (isOut) { stockClass = 'stock-out'; stockStatusTxt = 'หมดคลัง'; }

                    return `
                      <div class="product-card-compact">
                        <!-- Full Width Vertically Expanded Cropped Image -->
                        <div class="card-img-wrapper-compact">
                          ${p.imageUrl 
                            ? `<img src="${p.imageUrl}" alt="${p.name}" class="card-img-compact" onerror="this.onerror=null; this.parentNode.innerHTML='<span class=\\'card-img-placeholder-compact\\'>📦 ไม่มีรูปภาพ</span>';" />` 
                            : `<span class="card-img-placeholder-compact">📦 ไม่มีรูปภาพ</span>`
                          }
                        </div>

                        <!-- Bottom Information Block: Code, Location, Name, and Stock Info tightly grouped together -->
                        <div class="card-bottom-content">
                          <!-- Code & Location beneath Image -->
                          <div class="card-meta-bar">
                            <span class="card-code-compact">${p.code}</span>
                            <span class="card-location-badge" title="${p.building || 'หอพัก'}${p.location ? ` / ${p.location}` : ''}">
                              🏢 ${p.building || 'หอพัก'}${p.location ? ` / ${p.location}` : ''}
                            </span>
                          </div>

                          <!-- Product Name beneath Code -->
                          <div class="card-title-compact" title="${p.name}">
                            ${p.name}
                          </div>

                          <!-- Card Footer with Stock Info directly adjacent -->
                          <div class="card-footer-compact">
                            <div class="card-info-row-compact">
                              <span>คงเหลือ:</span>
                              <span class="card-stock-val ${stockClass}">${p.quantity} ${p.unit} (${stockStatusTxt})</span>
                            </div>
                            <div class="card-info-row-compact">
                              <span>เกณฑ์ต่ำ:</span>
                              <span>${p.minStock} ${p.unit}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>

              <!-- Category Page Footer -->
              <div class="page-footer">
                <div>หมวดหมู่อุปกรณ์: ${catName} (${catIdx + 1}/${activeCategories.length})${pageSubTitle}</div>
                <div>ผู้ออกเอกสาร: ${currentUser.fullName || 'เจ้าหน้าที่'} (${currentUser.role})</div>
              </div>
            </div>
          `;
        }).join('');
      } else {
        /* ------------------ LIST VIEW (TABLE WITH IMAGES & REPEATED HEADERS) ------------------ */
        return `
          <div class="category-page-container">
            <div>
              <!-- Running Header on Each Category Page -->
              <div class="running-header">
                <div class="running-header-title">
                  🏷️ ${catName} | บัญชีตรวจนับพัสดุและสต็อกสโตร์หอพัก
                </div>
                <div>หมวดที่ ${catIdx + 1}/${activeCategories.length} | ${todayFormatted}</div>
              </div>

              <!-- Category Banner -->
              <div class="cat-title-banner">
                <span>🏷️ หมวดหมู่อุปกรณ์: ${catName}</span>
                <span class="cat-badge-count">
                  ${catProducts.length} รายการ (${catUnits.toLocaleString()} ชิ้น)
                </span>
              </div>

              <table class="cat-inventory-table">
                <thead>
                  <!-- Repeat Category Name on Every Page Split -->
                  <tr class="cat-repeat-header-row">
                    <th colspan="9">
                      🏷️ หมวดหมู่อุปกรณ์: ${catName} &nbsp;|&nbsp; <span style="font-size: 8pt; font-weight: 500; opacity: 0.9;">จำนวน ${catProducts.length} รายการ (ยอดคงเหลือรวม ${catUnits.toLocaleString()} ชิ้น)</span>
                    </th>
                  </tr>
                  <tr class="cat-col-header-row">
                    <th style="width: 28px; text-align: center;">#</th>
                    <th style="width: 46px; text-align: center;">รูปภาพ</th>
                    <th style="width: 76px;">รหัสพัสดุ</th>
                    <th>ชื่อรายการพัสดุและอุปกรณ์</th>
                    <th style="width: 100px;">สถานที่เก็บ</th>
                    <th style="width: 55px; text-align: right;">เกณฑ์ต่ำ</th>
                    <th style="width: 70px; text-align: right;">คงเหลือ</th>
                    <th style="width: 65px; text-align: center;">สถานะ</th>
                    <th style="width: 75px; text-align: center;">ตรวจนับ</th>
                  </tr>
                </thead>
                <tbody>
                  ${catProducts.map((p, pIdx) => {
                    const isLow = p.quantity <= p.minStock && p.quantity > 0;
                    const isOut = p.quantity === 0;
                    let badgeClass = 'badge-status-normal';
                    let statusLabel = 'ปกติ';
                    if (isLow) { badgeClass = 'badge-status-low'; statusLabel = 'ใกล้หมด'; }
                    if (isOut) { badgeClass = 'badge-status-out'; statusLabel = 'หมดคลัง'; }

                    return `
                      <tr>
                        <td style="text-align: center; color: #64748b; font-size: 7.5pt; font-weight: 600;">${pIdx + 1}</td>
                        <td style="text-align: center; padding: 2px;">
                          <div class="table-thumb-wrapper">
                            ${p.imageUrl
                              ? `<img src="${p.imageUrl}" alt="${p.name}" class="table-thumb-img" onerror="this.onerror=null; this.parentNode.innerHTML='<span class=\\'table-thumb-empty\\'>📦</span>';" />`
                              : `<span class="table-thumb-empty">📦</span>`
                            }
                          </div>
                        </td>
                        <td style="font-family: monospace; font-weight: 700; color: #4338ca; font-size: 7.5pt;">${p.code}</td>
                        <td>
                          <div style="font-weight: 700; color: #0f172a;">${p.name}</div>
                        </td>
                        <td style="font-size: 7.5pt; color: #475569;">
                          ${p.building || '-'}${p.location ? ` / ${p.location}` : ''}
                        </td>
                        <td style="text-align: right; color: #64748b; font-size: 7.5pt;">${p.minStock} ${p.unit}</td>
                        <td style="text-align: right; font-weight: 700; color: ${isOut ? '#dc2626' : isLow ? '#d97706' : '#059669'}; font-size: 8pt;">
                          ${p.quantity} ${p.unit}
                        </td>
                        <td style="text-align: center;">
                          <span class="badge-status ${badgeClass}">${statusLabel}</span>
                        </td>
                        <td style="text-align: center; font-size: 7.5pt; color: #94a3b8;">
                          [ &nbsp; &nbsp; &nbsp; &nbsp; ]
                        </td>
                      </tr>
                    `;
                  }).join('')}
                  <tr class="cat-subtotal-row">
                    <td colspan="5" style="text-align: right; font-size: 8pt;">รวมยอดหมวด ${catName}:</td>
                    <td colspan="2" style="text-align: right; font-size: 8.5pt; color: #4338ca;">${catUnits.toLocaleString()} ชิ้น</td>
                    <td colspan="2" style="text-align: center; font-size: 7.5pt; color: #64748b;">${catProducts.length} รายการ</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Category Page Footer -->
            <div class="page-footer">
              <div>หมวดหมู่อุปกรณ์: ${catName} (${catIdx + 1}/${activeCategories.length})</div>
              <div>ผู้ออกเอกสาร: ${currentUser.fullName || 'เจ้าหน้าที่'} (${currentUser.role})</div>
            </div>
          </div>
        `;
      }
    }).join('')}

  </div>

</body>
</html>`;
}
