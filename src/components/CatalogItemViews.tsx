/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Product } from '../types';
import {
  Package,
  MapPin,
  CheckSquare,
  Square,
  AlertTriangle,
  Eye,
  ArrowUpRight,
  Plus,
  Camera,
  Edit3,
  ImageIcon
} from 'lucide-react';

interface CatalogItemViewsProps {
  catItems: Product[];
  printScope: 'ALL' | 'SELECTED_CATEGORIES' | 'SELECTED_ITEMS';
  selectedProductCodes: Set<string>;
  toggleProductForPrint: (code: string) => void;
  setPreviewImage?: (img: { url: string; title: string; code: string } | null) => void;
  onOpenImageModal: (product: Product, e?: React.MouseEvent) => void;
  handleOpenWithdrawModal: (product: Product, e?: React.MouseEvent) => void;
  handleOpenIntakeModal: (product: Product, e?: React.MouseEvent) => void;
}

export const CatalogGridView: React.FC<CatalogItemViewsProps> = ({
  catItems,
  printScope,
  selectedProductCodes,
  toggleProductForPrint,
  setPreviewImage,
  onOpenImageModal,
  handleOpenWithdrawModal,
  handleOpenIntakeModal
}) => {
  return (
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
              {/* Material Image Frame with Click to Change/Add Photo */}
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenImageModal(product, e);
                }}
                className="relative w-full aspect-4/3 bg-slate-100 rounded-lg overflow-hidden border border-slate-200/80 mb-3 group-hover:shadow-xs transition-all cursor-pointer group/img"
                title={product.imageUrl ? 'คลิกที่รูปภาพเพื่อเปลี่ยนรูปภาพใหม่' : 'คลิกเพื่อใส่รูปภาพพัสดุ'}
              >
                {/* Selection Checkbox for Printing */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleProductForPrint(product.code);
                  }}
                  className={`absolute top-2 left-2 z-20 p-1.5 rounded-lg backdrop-blur-xs transition-all cursor-pointer flex items-center gap-1 font-bold text-[10px] ${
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

                {/* Main Image or Placeholder */}
                {product.imageUrl ? (
                  <>
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                        e.currentTarget.parentElement?.classList.add('flex', 'items-center', 'justify-center');
                      }}
                    />
                    {/* Hover Overlay indicating click to replace image */}
                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/img:opacity-100 transition-opacity flex flex-col items-center justify-center text-white z-10 p-2 text-center backdrop-blur-2xs">
                      <div className="p-2 bg-white/20 rounded-full mb-1">
                        <Camera className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-[11px] font-bold">คลิกเพื่อเปลี่ยนรูปภาพ</span>
                      <span className="text-[9px] text-slate-200 mt-0.5">แทนที่รูปเดิม</span>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-2 text-center bg-slate-50 hover:bg-indigo-50/40 transition-colors">
                    <div className="p-2 rounded-full bg-slate-200/80 group-hover/img:bg-indigo-100 text-slate-400 group-hover/img:text-indigo-600 mb-1.5 transition-colors">
                      <Camera className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-600 group-hover/img:text-indigo-600 transition-colors">
                      คลิกเพื่อใส่รูปภาพ
                    </span>
                    <span className="text-[9px] text-slate-400 mt-0.5">ยังไม่มีรูปภาพ</span>
                  </div>
                )}

                {/* Quick Lightbox Preview Button (Eye) & Edit Image Button (Camera) */}
                <div className="absolute top-2 right-2 z-20 flex items-center gap-1">
                  {product.imageUrl && setPreviewImage && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewImage({ url: product.imageUrl!, title: product.name, code: product.code });
                      }}
                      className="p-1.5 bg-slate-900/70 hover:bg-slate-900 text-white rounded-lg backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                      title="ดูรูปภาพขนาดใหญ่ (Lightbox Preview)"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenImageModal(product, e);
                    }}
                    className="p-1.5 bg-indigo-600/90 hover:bg-indigo-700 text-white rounded-lg backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                    title={product.imageUrl ? "เปลี่ยนรูปภาพวัสดุ" : "เพิ่มรูปภาพพัสดุ"}
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Stock Status Tag */}
                <div className="absolute bottom-2 left-2 z-10">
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

              {/* Product Name */}
              <h4 className="font-bold text-slate-900 text-xs line-clamp-2 leading-tight mb-2 group-hover:text-indigo-600 transition-colors" title={product.name}>
                {product.name}
              </h4>

              {/* Location & Details */}
              <div className="space-y-1 text-[11px] text-slate-600 mb-3 bg-slate-100/70 p-2 rounded-lg border border-slate-200/50">
                {(product.building || product.location) ? (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                    <span className="truncate font-medium">
                      {product.building || ''} {product.location ? `• ${product.location}` : ''}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 opacity-50" />
                    <span className="italic text-[10px]">ไม่ได้ระบุสถานที่</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[10px]">
                  <span className="text-slate-400">เกณฑ์เตือน:</span>
                  <span className="font-semibold text-slate-700">{product.minStock} {product.unit}</span>
                </div>
              </div>
            </div>

            {/* Stock Balance & Action Controls */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-semibold text-slate-400">คงเหลือ:</span>
                <div className="text-right">
                  <span className={`text-base font-extrabold ${isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'}`}>
                    {product.quantity}
                  </span>
                  <span className="text-xs text-slate-500 ml-1 font-medium">{product.unit}</span>
                </div>
              </div>

              {/* Quick Intake and Withdraw Action Buttons */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={(e) => handleOpenWithdrawModal(product, e)}
                  disabled={isOut}
                  className={`py-2 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                    isOut
                      ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed'
                      : 'bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 hover:shadow-xs active:scale-95'
                  }`}
                  title={isOut ? 'พัสดุหมดคลัง ไม่สามารถเบิกได้' : 'คลิกเพื่อเปิดหน้าต่างเบิกพัสดุนี้'}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span>เบิก</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleOpenIntakeModal(product, e)}
                  className="py-2 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 hover:border-emerald-600 hover:shadow-xs active:scale-95 transition-all cursor-pointer shadow-2xs"
                  title="คลิกเพื่อเปิดหน้าต่างนำเข้าพัสดุนี้"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>นำเข้า</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const CatalogListView: React.FC<CatalogItemViewsProps> = ({
  catItems,
  printScope,
  selectedProductCodes,
  toggleProductForPrint,
  onOpenImageModal,
  handleOpenWithdrawModal,
  handleOpenIntakeModal
}) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <th className="py-3 px-4 w-12 text-center">#</th>
            <th className="py-3 px-4 w-16 text-center">รูปภาพ</th>
            <th className="py-3 px-4 w-28">รหัสพัสดุ</th>
            <th className="py-3 px-4">ชื่อรายการพัสดุ / หมวดหมู่</th>
            <th className="py-3 px-4 w-44">สถานที่จัดเก็บ</th>
            <th className="py-3 px-4 w-36 text-center">คงเหลือ / สถานะ</th>
            <th className="py-3 px-4 w-28 text-center">เกณฑ์เตือน</th>
            <th className="py-3 px-4 w-40 text-center">การจัดการด่วน</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs">
          {catItems.map((product, idx) => {
            const isLow = product.quantity <= product.minStock && product.quantity > 0;
            const isOut = product.quantity === 0;
            const isSelectedForPrint = selectedProductCodes.has(product.code);

            return (
              <tr
                key={product.code}
                className={`hover:bg-indigo-50/30 transition-colors ${
                  isSelectedForPrint && printScope === 'SELECTED_ITEMS'
                    ? 'bg-indigo-50/50 font-medium'
                    : idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'
                }`}
              >
                <td className="py-3 px-4 text-center">
                  {printScope === 'SELECTED_ITEMS' ? (
                    <button
                      type="button"
                      onClick={() => toggleProductForPrint(product.code)}
                      className="cursor-pointer text-slate-500 hover:text-indigo-600"
                    >
                      {isSelectedForPrint ? (
                        <CheckSquare className="h-4 w-4 text-indigo-600" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-300" />
                      )}
                    </button>
                  ) : (
                    <span className="text-slate-400 font-mono text-[11px]">{idx + 1}</span>
                  )}
                </td>
                {/* Image Thumbnail Column */}
                <td className="py-3 px-3 text-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenImageModal(product, e);
                    }}
                    className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 hover:border-indigo-400 transition-all cursor-pointer group/thumb inline-flex items-center justify-center shadow-2xs"
                    title={product.imageUrl ? "คลิกเพื่อเปลี่ยนรูปภาพ" : "คลิกเพื่อเพิ่มรูปภาพ"}
                  >
                    {product.imageUrl ? (
                      <>
                        <img 
                          src={product.imageUrl} 
                          alt={product.name} 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Camera className="h-3.5 w-3.5" />
                        </div>
                      </>
                    ) : (
                      <div className="text-slate-400 group-hover/thumb:text-indigo-600 flex items-center justify-center">
                        <Camera className="h-4 w-4" />
                      </div>
                    )}
                  </button>
                </td>
                <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                  <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 rounded text-[11px]">
                    {product.code}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-900">{product.name}</div>
                  <div className="text-[11px] text-slate-400">{product.category}</div>
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {(product.building || product.location) ? (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-indigo-500 shrink-0" />
                      <span>{product.building || ''} {product.location ? `• ${product.location}` : ''}</span>
                    </div>
                  ) : (
                    <span className="text-slate-300 italic text-[11px]">-</span>
                  )}
                </td>
                <td className="py-3 px-4 text-center">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className={`font-extrabold text-sm ${isOut ? 'text-rose-600' : isLow ? 'text-amber-600' : 'text-slate-900'}`}>
                      {product.quantity} <span className="text-xs font-normal text-slate-500">{product.unit}</span>
                    </span>
                    {isOut ? (
                      <span className="px-1.5 py-0.2 bg-rose-100 text-rose-700 text-[10px] font-bold rounded">
                        หมดคลัง
                      </span>
                    ) : isLow ? (
                      <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[10px] font-bold rounded">
                        ใกล้หมด
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded">
                        ปกติ
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4 text-center text-slate-600 font-semibold">
                  {product.minStock} {product.unit}
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleOpenWithdrawModal(product, e)}
                      disabled={isOut}
                      className={`px-2.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1 transition-all cursor-pointer ${
                        isOut
                          ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed'
                          : 'bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200'
                      }`}
                      title="เบิกพัสดุ"
                    >
                      <ArrowUpRight className="h-3 w-3" />
                      <span>เบิก</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenIntakeModal(product, e)}
                      className="px-2.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 transition-all cursor-pointer"
                      title="นำเข้าพัสดุ"
                    >
                      <Plus className="h-3 w-3" />
                      <span>รับเข้า</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
