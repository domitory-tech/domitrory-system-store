/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Package, ArrowUpRight, ArrowDownRight, RefreshCcw, LogOut, Menu, X, Warehouse, FileText, AlertCircle, Database, Users, Tags, ChevronLeft, ChevronRight, BookOpen, Sliders } from 'lucide-react';
import { User, Product, Transaction, Category } from './types';
import { INITIAL_PRODUCTS, INITIAL_TRANSACTIONS, INITIAL_CATEGORIES } from './data/mockData';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Intake from './components/Intake';
import Withdraw from './components/Withdraw';
import Logs from './components/Logs';
import UsersManagement from './components/UsersManagement';
import CategoriesManagement from './components/CategoriesManagement';
import Reports from './components/Reports';
import Catalog from './components/Catalog';
import ThresholdSettings from './components/ThresholdSettings';
import FirebaseConfig from './components/FirebaseConfig';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  initFirebaseConnection,
  seedInitialData,
  saveProduct,
  deleteProductFromDb,
  saveTransaction,
  deleteTransactionFromDb,
  saveUser,
  deleteUserFromDb,
  saveCategory,
  deleteCategoryFromDb,
  getGoogleDriveSettings,
  db,
  logDatabaseAction
} from './utils/firebase';
import { 
  saveSession, 
  getSessionUser, 
  clearStoredSession, 
  updateSessionUser, 
  getStoredSession 
} from './utils/session';
import { deleteImageFromGoogleDrive } from './utils/googleDriveUpload';
import { doc, deleteDoc, onSnapshot, collection } from 'firebase/firestore';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => getSessionUser());
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Firebase database states
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedProductCode, setSelectedProductCode] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const [isLoadingDb, setIsLoadingDb] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState<string>('');
  const [syncError, setSyncError] = useState<string | null>(null);

  // ข้อมูลผู้ใช้งานระบบสโตร์
  const [users, setUsers] = useState<User[]>([]);

  // Automatically persist locally as a secondary backup/fallback
  useEffect(() => {
    if (products.length > 0) {
      localStorage.setItem('gas_store_products', JSON.stringify(products));
    }
  }, [products]);

  useEffect(() => {
    if (transactions.length > 0) {
      localStorage.setItem('gas_store_transactions', JSON.stringify(transactions));
    }
  }, [transactions]);

  useEffect(() => {
    if (users.length > 0) {
      localStorage.setItem('gas_store_users', JSON.stringify(users));
    }
  }, [users]);

  useEffect(() => {
    if (categories.length > 0) {
      localStorage.setItem('gas_store_categories', JSON.stringify(categories));
    }
  }, [categories]);

  // Initialize and load from Firebase with real-time listeners
  useEffect(() => {
    let unsubscribeProducts: () => void;
    let unsubscribeTransactions: () => void;
    let unsubscribeUsers: () => void;
    let unsubscribeCategories: () => void;

    const setupFirebaseListeners = async () => {
      setIsLoadingDb(true);
      try {
        await initFirebaseConnection();
        // Seed initial data if DB is completely empty
        await seedInitialData();

        // Subscribe to products collection in real-time
        unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
          const prodList: Product[] = [];
          snapshot.forEach((doc) => {
            prodList.push(doc.data() as Product);
          });
          setProducts(prodList);
        }, (error) => {
          console.error("Products subscription error:", error);
        });

        // Subscribe to transactions collection in real-time
        unsubscribeTransactions = onSnapshot(collection(db, 'transactions'), (snapshot) => {
          const txList: Transaction[] = [];
          snapshot.forEach((doc) => {
            txList.push(doc.data() as Transaction);
          });
          // Sort transactions descending by timestamp
          const sorted = txList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setTransactions(sorted);
        }, (error) => {
          console.error("Transactions subscription error:", error);
        });

        // Subscribe to users collection in real-time
        unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
          const userList: User[] = [];
          snapshot.forEach((doc) => {
            userList.push(doc.data() as User);
          });
          setUsers(userList);
        }, (error) => {
          console.error("Users subscription error:", error);
        });

        // Subscribe to categories collection in real-time
        unsubscribeCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
          const catList: Category[] = [];
          snapshot.forEach((doc) => {
            catList.push(doc.data() as Category);
          });
          setCategories(catList);
        }, (error) => {
          console.error("Categories subscription error:", error);
        });

      } catch (err: any) {
        console.error('Failed to load Firebase data:', err);
        setSyncError('กำลังรันระบบในโหมดสำรองข้อมูลท้องถิ่น (Local Fallback Mode) เนื่องจากเชื่อมต่อ Firebase ไม่สำเร็จ: ' + err.message);
        
        // Load fallback from localStorage or mock data
        const savedProducts = localStorage.getItem('gas_store_products');
        const savedTransactions = localStorage.getItem('gas_store_transactions');
        const savedUsers = localStorage.getItem('gas_store_users');
        const savedCategories = localStorage.getItem('gas_store_categories');

        setProducts(savedProducts ? JSON.parse(savedProducts) : INITIAL_PRODUCTS);
        setTransactions(savedTransactions ? JSON.parse(savedTransactions) : INITIAL_TRANSACTIONS);
        setCategories(savedCategories ? JSON.parse(savedCategories) : INITIAL_CATEGORIES);
        setUsers(savedUsers ? JSON.parse(savedUsers) : [
          { username: 'admin', fullName: 'ผู้ดูแลระบบทั่วไป', role: 'Admin', password: 'admin1234' },
          { username: 'staff', fullName: 'เจ้าหน้าที่พัสดุหอพัก', role: 'Staff', password: 'staff1234' }
        ]);
      } finally {
        setIsLoadingDb(false);
      }
    };

    setupFirebaseListeners();

    return () => {
      if (unsubscribeProducts) unsubscribeProducts();
      if (unsubscribeTransactions) unsubscribeTransactions();
      if (unsubscribeUsers) unsubscribeUsers();
      if (unsubscribeCategories) unsubscribeCategories();
    };
  }, []);

  const handleAddUser = async (newUser: User) => {
    const nextUsers = [...users, newUser];
    setUsers(nextUsers);
    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveUser(newUser);
      setSyncSuccessMessage('บันทึกข้อมูลผู้ใช้ใหม่ลง Firebase สำเร็จ!');
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('บันทึกข้อมูลล้มเหลว: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteUser = async (username: string) => {
    const nextUsers = users.filter((u) => u.username !== username);
    setUsers(nextUsers);
    setIsSyncing(true);
    setSyncError(null);
    try {
      await deleteUserFromDb(username);
      setSyncSuccessMessage('ลบข้อมูลผู้ใช้จาก Firebase สำเร็จ!');
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('ลบข้อมูลล้มเหลว: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateUser = async (oldUsername: string, updatedUser: User) => {
    const nextUsers = users.map((u) => (u.username === oldUsername ? updatedUser : u));
    setUsers(nextUsers);
    if (currentUser && currentUser.username === oldUsername) {
      setCurrentUser(updatedUser);
      updateSessionUser(updatedUser);
    }
    setIsSyncing(true);
    setSyncError(null);
    try {
      if (oldUsername !== updatedUser.username) {
        await deleteUserFromDb(oldUsername);
      }
      await saveUser(updatedUser);
      setSyncSuccessMessage('อัปเดตข้อมูลผู้ใช้ใน Firebase สำเร็จ!');
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('บันทึกข้อมูลล้มเหลว: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // Handlers for Categories Management
  const handleAddCategory = async (newCategory: Category) => {
    setCategories(prev => [...prev, newCategory]);
    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveCategory(newCategory);
      setSyncSuccessMessage(`บันทึกหมวดหมู่ "${newCategory.name}" สำเร็จ!`);
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการบันทึกหมวดหมู่: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateCategory = async (oldCategory: Category, updatedCategory: Category) => {
    setCategories(prev => prev.map(c => c.id === updatedCategory.id ? updatedCategory : c));
    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveCategory(updatedCategory);
      // If name changed, update existing products with old category name
      if (oldCategory.name !== updatedCategory.name) {
        const affectedProducts = products.filter(p => p.category === oldCategory.name);
        for (const p of affectedProducts) {
          const updatedP = { ...p, category: updatedCategory.name };
          await saveProduct(updatedP);
        }
      }
      setSyncSuccessMessage(`แก้ไขข้อมูลหมวดหมู่ "${updatedCategory.name}" สำเร็จ!`);
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการแก้ไขหมวดหมู่: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteCategory = async (categoryToDelete: Category) => {
    setCategories(prev => prev.filter(c => c.id !== categoryToDelete.id));
    setIsSyncing(true);
    setSyncError(null);
    try {
      await deleteCategoryFromDb(categoryToDelete.id);
      setSyncSuccessMessage(`ลบหมวดหมู่ "${categoryToDelete.name}" สำเร็จ!`);
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการลบหมวดหมู่: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // ดึงรายการประเภทหมวดหมู่ที่มีในฐานข้อมูล
  const categoriesList = categories.length > 0 
    ? categories.map(cat => cat.name) 
    : INITIAL_CATEGORIES.map(cat => cat.name);

  // เข้าสู่ระบบสำเร็จ -> บันทึก session ลงใน localStorage อายุ 1 วัน
  const handleLoginSuccess = (user: User) => {
    saveSession(user);
    setCurrentUser(user);
    setActiveTab('dashboard');
    logDatabaseAction(`ผู้ใช้งาน ${user.fullName} (@${user.username}) เข้าสู่ระบบสำเร็จ [บทบาท: ${user.role}] (บันทึก Session 1 วัน)`, 'success');
  };

  // ออกจากระบบ -> ล้าง session ออกจาก localStorage ทันที
  const handleLogout = () => {
    if (currentUser) {
      logDatabaseAction(`ผู้ใช้งาน ${currentUser.fullName} (@${currentUser.username}) ออกจากระบบ`, 'info');
    }
    clearStoredSession();
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  // ตรวจสอบอายุของ Session ทุก 1 นาที หากเปิดทิ้งไว้เกิน 1 วัน จะ Logout อัตโนมัติ
  useEffect(() => {
    const checkSessionInterval = setInterval(() => {
      if (currentUser) {
        const validSession = getStoredSession();
        if (!validSession) {
          clearStoredSession();
          setCurrentUser(null);
        }
      }
    }, 60000); // ทุก 60 วินาที

    return () => clearInterval(checkSessionInterval);
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      const tabLabels: Record<string, string> = {
        dashboard: 'แผงควบคุมหลัก (Dashboard)',
        inventory: 'ทะเบียนคลังพัสดุ (Inventory)',
        intake: 'นำเข้าพัสดุ (Intake)',
        withdraw: 'เบิกจ่ายพัสดุ (Withdraw)',
        logs: 'ประวัติการเคลื่อนไหว (Activity Logs)',
        reports: 'รายงานและสถิติ (Reports)',
        firebase_db: 'จัดการฐานข้อมูล Cloud Firestore & Google Drive',
        users: 'จัดการข้อมูลผู้ใช้ (User Management)'
      };
      const label = tabLabels[activeTab] || activeTab;
      logDatabaseAction(`ผู้ใช้งาน ${currentUser.fullName} เข้าสู่เมนู: ${label}`, 'info');
    }
  }, [activeTab, currentUser]);

  // ดึงสินค้าจากหน้าจอเพื่อเข้าไปจัดการนำเข้า
  const handleSelectProductForIntake = (code: string) => {
    setSelectedProductCode(code);
    setActiveTab('intake');
  };

  // ดึงสินค้าจากหน้าจอเพื่อเข้าไปจัดการเบิกจ่าย
  const handleSelectProductForWithdraw = (code: string) => {
    setSelectedProductCode(code);
    setActiveTab('withdraw');
  };

  // ประมวลผลนำเข้าพัสดุ
  const handleProcessIntake = async (data: {
    code: string;
    name: string;
    category: string;
    quantity: number;
    minStock: number;
    unit: string;
    imageBase64?: string;
    note?: string;
    building?: string;
    location?: string;
  }) => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const isStaffOrAdmin = currentUser?.role === 'Admin' || currentUser?.role === 'Staff';
    
    // อัปเดตพัสดุ
    let updatedProduct: Product;
    const prevItem = products.find(p => p.code === data.code);
    const prevQty = prevItem ? prevItem.quantity : 0;
    const newQty = prevQty + (data.quantity > 0 ? data.quantity : 0);
    
    if (prevItem) {
      updatedProduct = {
        ...prevItem,
        name: isStaffOrAdmin && data.name ? data.name : prevItem.name,
        category: isStaffOrAdmin && data.category ? data.category : prevItem.category,
        quantity: newQty,
        minStock: (isStaffOrAdmin && data.minStock !== undefined) ? data.minStock : (data.minStock !== undefined ? data.minStock : prevItem.minStock),
        unit: isStaffOrAdmin && data.unit ? data.unit : prevItem.unit,
        building: (isStaffOrAdmin && data.building) ? data.building : (prevItem.building || data.building),
        location: (isStaffOrAdmin && data.location) ? data.location : (prevItem.location || data.location),
        updatedAt: timestamp,
        imageUrl: data.imageBase64 || prevItem.imageUrl
      };
    } else {
      updatedProduct = {
        code: data.code,
        name: data.name,
        category: data.category,
        quantity: Math.max(0, data.quantity),
        minStock: data.minStock,
        unit: data.unit,
        imageUrl: data.imageBase64 || undefined,
        updatedAt: timestamp,
        building: data.building,
        location: data.location
      };
    }

    setProducts((prev) => {
      const idx = prev.findIndex(p => p.code === data.code);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = updatedProduct;
        return updated;
      } else {
        return [updatedProduct, ...prev];
      }
    });

    // If quantity > 0, generate intake transaction
    let newTx: Transaction | null = null;
    if (data.quantity > 0) {
      newTx = {
        id: `TX-IN-${Date.now()}`,
        code: data.code,
        productName: prevItem ? prevItem.name : data.name,
        category: prevItem ? prevItem.category : data.category,
        type: 'INTAKE',
        quantity: data.quantity,
        prevQuantity: prevQty,
        newQuantity: newQty,
        operator: currentUser?.fullName || 'ผู้ดูแลระบบทั่วไป',
        note: data.note,
        timestamp: timestamp
      };
      setTransactions((prev) => [newTx!, ...prev]);
    }

    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveProduct(updatedProduct);
      if (newTx) {
        await saveTransaction(newTx);
        setSyncSuccessMessage('บันทึกนำเข้าพัสดุลง Firebase สำเร็จ!');
      } else {
        setSyncSuccessMessage('บันทึกการปรับปรุงจุดแจ้งเตือนพัสดุลง Firebase สำเร็จ!');
      }
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการบันทึกข้อมูลลง Firebase: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // ประมวลผลเบิกจ่ายพัสดุ
  const handleProcessWithdraw = async (data: {
    code: string;
    quantity: number;
    recipient: string;
    note?: string;
    operator?: string;
  }) => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const item = products.find(p => p.code === data.code);
    if (!item) return;

    const newQty = Math.max(0, item.quantity - data.quantity);
    const updatedProduct = {
      ...item,
      quantity: newQty,
      updatedAt: timestamp
    };

    const newTx: Transaction = {
      id: `TX-OUT-${Date.now()}`,
      code: data.code,
      productName: item.name,
      category: item.category,
      type: 'WITHDRAW',
      quantity: data.quantity,
      prevQuantity: item.quantity,
      newQuantity: newQty,
      operator: data.operator || currentUser?.fullName || 'เจ้าหน้าที่พัสดุหอพัก',
      recipient: data.recipient,
      note: data.note,
      timestamp: timestamp
    };

    setProducts((prev) => prev.map((p) => (p.code === data.code ? updatedProduct : p)));
    setTransactions((prev) => [newTx, ...prev]);

    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveProduct(updatedProduct);
      await saveTransaction(newTx);
      setSyncSuccessMessage('บันทึกเบิกจ่ายพัสดุลง Firebase สำเร็จ!');
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการบันทึกข้อมูลลง Firebase: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // แก้ไขรายละเอียดพัสดุ
  const handleEditProduct = async (updatedProduct: Product) => {
    setProducts((prev) => prev.map((p) => (p.code === updatedProduct.code ? updatedProduct : p)));
    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveProduct(updatedProduct);
      setSyncSuccessMessage('แก้ไขข้อมูลพัสดุใน Firebase สำเร็จ!');
      setTimeout(() => setSyncSuccessMessage(''), 3000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการแก้ไขข้อมูล: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // แก้ไขจุดแจ้งเตือนหรือรายละเอียดพัสดุพร้อมกันหลายรายการ (Batch Update)
  const handleBatchUpdateProducts = async (updatedList: Product[]) => {
    if (updatedList.length === 0) return;
    const updatedMap = new Map(updatedList.map(p => [p.code, p]));
    setProducts(prev => prev.map(p => updatedMap.get(p.code) || p));

    setIsSyncing(true);
    setSyncError(null);
    try {
      for (const p of updatedList) {
        await saveProduct(p);
      }
      setSyncSuccessMessage(`อัปเดตข้อมูลพัสดุ ${updatedList.length} รายการลง Firebase สำเร็จ!`);
      setTimeout(() => setSyncSuccessMessage(''), 3500);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการอัปเดตข้อมูลเป็นกลุ่ม: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // แก้ไขรายการประวัติและยอดนำเข้า/เบิกจ่าย (เฉพาะ Admin)
  const handleUpdateTransaction = async (oldTx: Transaction, updatedTx: Transaction) => {
    if (currentUser?.role !== 'Admin') {
      alert('⚠️ เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถแก้ไขรายการประวัติและยอดนำเข้าได้');
      return;
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const diff = updatedTx.quantity - oldTx.quantity;
    
    // Find target product to recalculate stock
    const targetProduct = products.find(p => p.code === updatedTx.code);
    let updatedProduct: Product | null = null;

    if (targetProduct) {
      const stockAdjustment = updatedTx.type === 'INTAKE' ? diff : -diff;
      const newStockQty = Math.max(0, targetProduct.quantity + stockAdjustment);
      
      updatedProduct = {
        ...targetProduct,
        quantity: newStockQty,
        updatedAt: timestamp
      };
    }

    // Update transactions state
    setTransactions(prev => prev.map(t => (t.id === updatedTx.id ? {
      ...updatedTx,
      newQuantity: updatedProduct ? updatedProduct.quantity : updatedTx.newQuantity
    } : t)));

    if (updatedProduct) {
      setProducts(prev => prev.map(p => (p.code === updatedProduct!.code ? updatedProduct! : p)));
    }

    setIsSyncing(true);
    setSyncError(null);
    try {
      await saveTransaction(updatedTx);
      if (updatedProduct) {
        await saveProduct(updatedProduct);
      }
      setSyncSuccessMessage(`แก้ไขรายการ ${updatedTx.id} และปรับปรุงยอดคลังใน Firebase สำเร็จ!`);
      setTimeout(() => setSyncSuccessMessage(''), 3500);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการแก้ไขรายการ: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // ลบรายการประวัติและคืนยอดสต็อก (เฉพาะ Admin)
  const handleDeleteTransaction = async (txToDelete: Transaction, revertStock: boolean = true) => {
    if (currentUser?.role !== 'Admin') {
      alert('⚠️ เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถลบรายการได้');
      return;
    }

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const targetProduct = products.find(p => p.code === txToDelete.code);
    let updatedProduct: Product | null = null;

    if (revertStock && targetProduct) {
      const stockAdjustment = txToDelete.type === 'INTAKE' ? -txToDelete.quantity : txToDelete.quantity;
      const newStockQty = Math.max(0, targetProduct.quantity + stockAdjustment);
      
      updatedProduct = {
        ...targetProduct,
        quantity: newStockQty,
        updatedAt: timestamp
      };
    }

    setTransactions(prev => prev.filter(t => t.id !== txToDelete.id));

    if (updatedProduct) {
      setProducts(prev => prev.map(p => (p.code === updatedProduct!.code ? updatedProduct! : p)));
    }

    setIsSyncing(true);
    setSyncError(null);
    try {
      await deleteTransactionFromDb(txToDelete.id);
      if (updatedProduct) {
        await saveProduct(updatedProduct);
      }
      setSyncSuccessMessage(`ลบรายการ ${txToDelete.id} และปรับปรุงยอดคลังใน Firebase สำเร็จ!`);
      setTimeout(() => setSyncSuccessMessage(''), 3500);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการลบรายการ: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // ลบพัสดุออกจากระบบ
  const handleDeleteProduct = async (code: string) => {
    const productToDelete = products.find((p) => p.code === code);
    setProducts((prev) => prev.filter((p) => p.code !== code));
    setIsSyncing(true);
    setSyncError(null);
    try {
      let driveMsg = '';
      if (productToDelete) {
        const driveSettings = await getGoogleDriveSettings();
        if (driveSettings.scriptUrl) {
          const selectedCatObj = categories.find(c => c.name === productToDelete.category);
          const deleteRes = await deleteImageFromGoogleDrive({
            imageUrl: productToDelete.imageUrl || '',
            categoryName: productToDelete.category,
            folderId: selectedCatObj?.folderId,
            productCode: productToDelete.code,
            productName: productToDelete.name,
            folderUrl: driveSettings.url,
            scriptUrl: driveSettings.scriptUrl
          });
          if (deleteRes.success) {
            driveMsg = ' (ลบไฟล์รูปภาพใน Google Drive สำเร็จ)';
          }
        }
      }

      await deleteProductFromDb(code);
      setSyncSuccessMessage(`ลบข้อมูลพัสดุ ${code} ออกจากคลังสำเร็จ!${driveMsg}`);
      setTimeout(() => setSyncSuccessMessage(''), 4000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการลบข้อมูล: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // เปิดโมดอลยืนยันล้างข้อมูล
  const handleResetLocalData = () => {
    setIsResetModalOpen(true);
  };

  // ดำเนินการล้างข้อมูลรายการพัสดุและประวัติเคลื่อนไหวจริงเมื่อผู้ใช้ยืนยันในโมดอล
  const handleConfirmResetData = async () => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const driveSettings = await getGoogleDriveSettings();
      for (const p of products) {
        if (p.imageUrl && driveSettings.scriptUrl) {
          const selectedCatObj = categories.find(c => c.name === p.category);
          await deleteImageFromGoogleDrive({
            imageUrl: p.imageUrl,
            categoryName: p.category,
            folderId: selectedCatObj?.folderId,
            productCode: p.code,
            productName: p.name,
            folderUrl: driveSettings.url,
            scriptUrl: driveSettings.scriptUrl
          });
        }
        await deleteProductFromDb(p.code);
      }
      for (const t of transactions) {
        await deleteDoc(doc(db, 'transactions', t.id));
      }
      setProducts([]);
      setTransactions([]);
      setIsResetModalOpen(false);
      setSyncSuccessMessage('ล้างรายการพัสดุ (products), รูปภาพใน Google Drive และประวัติเคลื่อนไหว (transactions) ในระบบสำเร็จ!');
      setTimeout(() => setSyncSuccessMessage(''), 4000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการล้างข้อมูล: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // นำเข้าข้อมูลและเขียนทับฐานข้อมูลเดิม (Restore DB)
  const handleRestoreLocalData = async (
    restoredProducts: Product[],
    restoredTransactions: Transaction[],
    restoredUsers: User[]
  ) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      // 1. ล้างข้อมูลเก่า
      for (const p of products) {
        await deleteProductFromDb(p.code);
      }
      for (const t of transactions) {
        await deleteDoc(doc(db, 'transactions', t.id));
      }
      
      // ลบผู้ใช้เก่ายกเว้น user ปัจจุบัน เพื่อป้องกัน session ปัญหาหลุดกลางคัน
      for (const u of users) {
        if (u.username !== currentUser?.username) {
          await deleteUserFromDb(u.username);
        }
      }

      // 2. นำเข้าข้อมูลใหม่จากไฟล์สำรอง
      for (const p of restoredProducts) {
        await saveProduct(p);
      }
      for (const t of restoredTransactions) {
        await saveTransaction(t);
      }
      for (const u of restoredUsers) {
        await saveUser(u);
      }

      setProducts(restoredProducts);
      setTransactions(restoredTransactions);
      setUsers(restoredUsers);

      setSyncSuccessMessage('กู้คืนฐานข้อมูลจากไฟล์สำรอง (Restore DB) เรียบร้อยสมบูรณ์แล้ว!');
      setTimeout(() => setSyncSuccessMessage(''), 4000);
    } catch (err: any) {
      setSyncError('เกิดข้อผิดพลาดในการนำเข้าข้อมูลสำรอง: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  if (!currentUser) {
    return (
      <>
        <Login onLoginSuccess={handleLoginSuccess} users={users} />
        <OfflineIndicator />
      </>
    );
  }

  // Loading Screen for Firestore DB
  if (isLoadingDb) {
    return (
      <div id="db-loading-screen" className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <div className="p-8 bg-white rounded-2xl border border-slate-200 shadow-xl text-center max-w-sm space-y-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent mx-auto"></div>
          <h2 className="font-bold text-slate-800 text-sm">กำลังเชื่อมต่อฐานข้อมูล Cloud...</h2>
          <p className="text-xs text-slate-500">กรุณารอสักครู่ ระบบกำลังจัดเตรียมข้อมูลคลังพัสดุจาก console.firebase.google.com</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'แผงควบคุมหลัก', icon: LayoutDashboard },
    { id: 'categories', label: 'หมวดหมู่อุปกรณ์', icon: Tags },
    { id: 'inventory', label: 'ทะเบียนคลังพัสดุ', icon: Package },
    { id: 'catalog', label: 'แคตตาล็อกวัสดุอุปกรณ์', icon: BookOpen },
    { id: 'intake', label: 'นำเข้าพัสดุ', icon: ArrowUpRight },
    { id: 'withdraw', label: 'เบิกจ่ายพัสดุ', icon: ArrowDownRight },
    { id: 'logs', label: 'ประวัติการเคลื่อนไหว', icon: RefreshCcw },
    { id: 'thresholds', label: 'ตั้งค่าแจ้งเตือนขั้นต่ำ', icon: Sliders },
    { id: 'reports', label: 'รายงาน พิมพ์ (Export)', icon: FileText },
    ...(currentUser.role === 'Admin' ? [
      { id: 'firebase_db', label: '🔥 ฐานข้อมูล Firebase', icon: Database },
      { id: 'users', label: 'จัดการข้อมูลผู้ใช้', icon: Users }
    ] : []),
  ];

  return (
    <div id="main-application-frame" className="min-h-screen bg-slate-50 flex flex-col lg:flex-row font-sans text-slate-800">
      
      {/* SIDEBAR ON DESKTOP ONLY */}
      <aside 
        id="desktop-sidebar" 
        className={`hidden lg:flex flex-col bg-slate-100 text-slate-700 border-r border-slate-200 shrink-0 select-none transition-all duration-300 ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Brand Banner */}
        <div className={`p-4 lg:p-5 border-b border-slate-200 flex items-center justify-between gap-2 ${isSidebarCollapsed ? 'justify-center' : ''}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-indigo-600 rounded-xl text-white shrink-0">
              <Warehouse className="h-5 w-5" />
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0">
                <h1 className="font-bold text-slate-900 text-sm tracking-tight truncate">ระบบบริหารจัดการสโตร์หอพัก</h1>
                <p className="text-[10px] text-slate-500 font-light mt-0.5 truncate">เบิก-นำเข้า-จ่ายพัสดุ</p>
              </div>
            )}
          </div>
          {/* Collapse/Expand Toggle Button for Desktop */}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors hidden lg:block shrink-0"
            title={isSidebarCollapsed ? "ขยายเมนูด้านข้าง" : "ย่อเมนูด้านข้างเพื่อเพิ่มพื้นที่"}
          >
            {isSidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* User Information Profile */}
        <div className={`mt-3 mx-3 bg-slate-200/55 rounded-2xl border border-slate-200/80 transition-all ${isSidebarCollapsed ? 'p-2 flex justify-center' : 'p-3.5'}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 bg-indigo-600 text-white font-bold rounded-lg flex items-center justify-center text-xs shrink-0 shadow-sm">
              {currentUser.fullName.charAt(0)}
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{currentUser.fullName}</p>
                <span className="inline-block text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-bold uppercase mt-0.5">
                  {currentUser.role}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Google Sheets Connection Status Badge */}
        {!isSidebarCollapsed && (
          <div className="mx-3 mt-2 px-3 py-1.5 bg-white border border-slate-200/60 rounded-xl flex items-center justify-between text-[10px]">
            <span className="text-slate-400 font-medium">คลังข้อมูลหลัก:</span>
            <div className="flex items-center gap-1.5 text-emerald-600 font-bold">
              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              Cloud Firestore
            </div>
          </div>
        )}

        {/* Sidebar Menu Links */}
        <nav className="flex-1 px-3 mt-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={isSidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                  isSidebarCollapsed ? 'p-3 justify-center' : 'px-3.5 py-2.5'
                } ${
                  active 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Install & Logout Bar */}
        <div className="p-3 border-t border-slate-200 space-y-2">
          <PWAInstallButton compact={isSidebarCollapsed} />
          <button
            id="btn-logout-sidebar"
            onClick={handleLogout}
            title={isSidebarCollapsed ? "ออกจากระบบ" : undefined}
            className={`w-full flex items-center gap-3 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              isSidebarCollapsed ? 'p-3 justify-center' : 'px-3.5 py-2.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isSidebarCollapsed && <span>ออกจากระบบ</span>}
          </button>
        </div>
      </aside>

      {/* MOBILE & TABLET TOP APP BAR / HEADER */}
      <header id="mobile-header" className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md text-slate-800 px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0 select-none shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 bg-indigo-600 text-white rounded-xl shrink-0 shadow-xs">
            <Warehouse className="h-4.5 w-4.5" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-slate-900 text-xs sm:text-sm leading-tight truncate">ระบบสโตร์หอพัก</span>
            <span className="text-[9px] text-emerald-600 font-semibold flex items-center gap-1 mt-0.5">
              <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              Cloud Firestore
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          {/* User Badge Avatar */}
          <div className="h-8 w-8 bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold rounded-full flex items-center justify-center text-xs shrink-0">
            {currentUser.fullName.charAt(0)}
          </div>
          {/* Hidden Drawer Toggle Button */}
          <button
            id="btn-toggle-mobile-menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-700 cursor-pointer transition-colors"
            aria-label="เปิดซ่อนเมนู"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* MOBILE & TABLET SLIDE-OVER HIDDEN DRAWER MENU (ซ่อนเมนูแบบสไลด์ข้าง) */}
      {mobileMenuOpen && (
        <div id="mobile-drawer-overlay" className="fixed inset-0 z-50 lg:hidden flex select-none animate-fade-in">
          {/* Semi-transparent dark backdrop */}
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Slide Drawer Content */}
          <aside className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col justify-between z-10 overflow-y-auto">
            <div>
              {/* Drawer Brand Header */}
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-indigo-500 rounded-lg text-white">
                    <Warehouse className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm">ระบบสโตร์หอพัก</h3>
                    <p className="text-[10px] text-slate-400">เมนูจัดการระบบ (Mobile & Tablet View)</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Drawer User Profile */}
              <div className="p-4 bg-indigo-50/60 border-b border-indigo-100/60">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 bg-indigo-600 text-white font-bold rounded-xl flex items-center justify-center text-sm shadow-sm">
                    {currentUser.fullName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{currentUser.fullName}</p>
                    <span className="inline-block text-[9px] bg-indigo-100 text-indigo-700 font-bold uppercase px-1.5 py-0.5 rounded mt-0.5">
                      {currentUser.role}
                    </span>
                  </div>
                </div>
              </div>

              {/* Nav Items List */}
              <nav className="p-3 space-y-1">
                <p className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">เมนูหลัก</p>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        active 
                          ? 'bg-indigo-600 text-white shadow-sm' 
                          : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200/80'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Install & Logout Footer */}
            <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-2">
              <PWAInstallButton />
              <button
                id="btn-logout-mobile-drawer"
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <LogOut className="h-4.5 w-4.5" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MOBILE & TABLET BOTTOM QUICK NAVIGATION BAR (แถบเมนูด้านล่างสไตล์แอปมือถือ) */}
      <nav id="mobile-bottom-nav" className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-2 flex justify-around items-center shadow-lg select-none">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'dashboard' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>แดชบอร์ด</span>
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'inventory' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Package className="h-5 w-5" />
          <span>คลังพัสดุ</span>
        </button>

        <button
          onClick={() => setActiveTab('intake')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'intake' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowUpRight className="h-5 w-5" />
          <span>นำเข้า</span>
        </button>

        <button
          onClick={() => setActiveTab('withdraw')}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'withdraw' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ArrowDownRight className="h-5 w-5" />
          <span>เบิกจ่าย</span>
        </button>

        <button
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl text-[10px] sm:text-xs font-bold transition-colors cursor-pointer ${
            mobileMenuOpen ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span>เมนูทั้งหมด</span>
        </button>
      </nav>

      {/* CORE CONTENT PANEL */}
      <main id="main-content-panel" className="flex-1 overflow-y-auto p-4 sm:p-5 md:p-6 lg:p-8 pb-24 lg:pb-8 flex flex-col">

        {/* Global Firebase Background Sync Notifications */}
        {(isSyncing || syncSuccessMessage || syncError) && (
          <div className="mb-4 transition-all duration-300">
            {isSyncing && (
              <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-700 font-semibold animate-pulse shadow-sm w-fit">
                <RefreshCcw className="h-3.5 w-3.5 text-indigo-500 animate-spin" />
                <span>กำลังบันทึกและซิงค์ข้อมูลลง Cloud Firestore...</span>
              </div>
            )}
            {syncSuccessMessage && !isSyncing && (
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 font-bold shadow-sm w-fit animate-fade-in">
                <span className="h-2 w-2 bg-emerald-500 rounded-full"></span>
                <span>{syncSuccessMessage}</span>
              </div>
            )}
            {syncError && !isSyncing && (
              <div className="flex items-center gap-2 px-4 py-2 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 font-bold shadow-sm w-fit">
                <AlertCircle className="h-4 w-4 text-rose-500" />
                <span>{syncError}</span>
              </div>
            )}
          </div>
        )}

        <div className="space-y-6 flex-grow pb-8">
          {/* Render Active View Tab */}
          {activeTab === 'dashboard' && (
            <Dashboard
              products={products}
              transactions={transactions}
              onNavigateToTab={(tab) => setActiveTab(tab)}
              onSelectProductForIntake={handleSelectProductForIntake}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'inventory' && (
            <Inventory
              products={products}
              categories={categoriesList}
              categoriesData={categories}
              currentUser={currentUser}
              onSelectProductForIntake={handleSelectProductForIntake}
              onSelectProductForWithdraw={handleSelectProductForWithdraw}
              onIntake={handleProcessIntake}
              onWithdraw={handleProcessWithdraw}
              onNavigateToTab={(tab) => setActiveTab(tab)}
              onEditProduct={handleEditProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'thresholds' && (
            <ThresholdSettings
              products={products}
              categories={categories}
              categoriesList={categoriesList}
              currentUser={currentUser}
              onUpdateProduct={handleEditProduct}
              onBatchUpdateProducts={handleBatchUpdateProducts}
              onSelectProductForIntake={handleSelectProductForIntake}
            />
          )}

          {activeTab === 'categories' && (
            <CategoriesManagement
              categories={categories}
              products={products}
              onAddCategory={handleAddCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteCategory={handleDeleteCategory}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'intake' && (
            <Intake
              products={products}
              categories={categoriesList}
              categoriesData={categories}
              currentUser={currentUser}
              onAddTransaction={handleProcessIntake}
              onUpdateProduct={handleEditProduct}
              selectedProductCode={selectedProductCode}
              clearSelectedProductCode={() => setSelectedProductCode('')}
            />
          )}

          {activeTab === 'withdraw' && (
            <Withdraw
              products={products}
              categories={categoriesList}
              currentUser={currentUser}
              onAddTransaction={handleProcessWithdraw}
              selectedProductCode={selectedProductCode}
              clearSelectedProductCode={() => setSelectedProductCode('')}
            />
          )}

          {activeTab === 'logs' && (
            <Logs
              transactions={transactions}
              categories={categoriesList}
              products={products}
              currentUser={currentUser}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === 'reports' && (
            <Reports
              products={products}
              transactions={transactions}
              categories={categoriesList}
            />
          )}

          {activeTab === 'catalog' && (
            <Catalog
              products={products}
              categories={categories}
              categoriesList={categoriesList}
              currentUser={currentUser}
              onIntake={handleProcessIntake}
              onWithdraw={handleProcessWithdraw}
              onUpdateProduct={handleEditProduct}
            />
          )}

          {activeTab === 'firebase_db' && currentUser.role === 'Admin' && (
            <FirebaseConfig
              products={products}
              transactions={transactions}
              users={users}
              onResetData={handleResetLocalData}
              onRestoreData={handleRestoreLocalData}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'users' && currentUser.role === 'Admin' && (
            <UsersManagement
              users={users}
              onAddUser={handleAddUser}
              onDeleteUser={handleDeleteUser}
              onUpdateUser={handleUpdateUser}
              currentUser={currentUser}
            />
          )}
        </div>

        {/* System Designer Credit Footer */}
        <footer className="mt-auto pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-slate-400 select-none">
          <div>
            © {new Date().getFullYear()} ระบบคลังสโตร์และจัดการพัสดุหอพักกลาง
          </div>
          <div className="text-center sm:text-right flex flex-col sm:items-end gap-1">
            <span className="font-bold text-slate-600 flex items-center justify-center sm:justify-end gap-1">
              💻 ผู้ออกแบบระบบ โดย: <a href="mailto:eakpon@gmail.com" className="text-indigo-600 hover:underline">eakpon@gmail.com</a>
            </span>
            <span className="font-mono text-[9px] text-slate-400">
              code: AI studio Run : <a href="https://github.com/" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline inline">( https://github.com/ )</a>
            </span>
          </div>
        </footer>
      </main>

      {/* RESET DB CONFIRMATION MODAL */}
      {isResetModalOpen && (
        <div id="reset-db-modal" className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-rose-100 shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-600 to-red-700 p-5 text-white flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl">
                <AlertCircle className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-base tracking-tight">ยืนยันการล้างข้อมูลในคลัง (Reset DB)</h3>
                <p className="text-xs text-rose-100 mt-0.5 font-light">โปรดตรวจสอบรายละเอียดขอบเขตการลบข้อมูลก่อนดำเนินการ</p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs text-slate-700">
              <p className="font-bold text-slate-900 text-sm">
                ⚠️ คุณแน่ใจหรือไม่ว่าต้องการล้างข้อมูลในระบบ?
              </p>

              <div className="bg-rose-50 border border-rose-200/80 rounded-xl p-4 space-y-2">
                <p className="font-bold text-rose-800 text-[11px] uppercase tracking-wider">ขอบเขตคอลเลกชันที่จะถูกล้างข้อมูล (Cleared Collections):</p>
                <ul className="space-y-1.5 text-rose-900 font-medium list-disc pl-4">
                  <li><strong>products (รายการพัสดุ):</strong> จะถูกล้างข้อมูลพัสดุออกทั้งหมด (ไม่ลบตาราง)</li>
                  <li><strong>transactions (ประวัติเคลื่อนไหว):</strong> จะถูกล้างประวัติออกทั้งหมด (ไม่ลบตาราง)</li>
                </ul>
              </div>

              <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-4 space-y-2">
                <p className="font-bold text-emerald-800 text-[11px] uppercase tracking-wider">ข้อมูลส่วนที่จะถูกรักษาไว้ตามเดิม (Preserved Data):</p>
                <ul className="space-y-1 text-emerald-900 font-medium list-disc pl-4">
                  <li><strong>settings (การตั้งค่า):</strong> จะคงอยู่ตามเดิม ไม่ถูกลบหรือแก้ไข</li>
                  <li><strong>users (ข้อมูลผู้ใช้งาน):</strong> จะคงอยู่ตามเดิม ไม่ถูกลบหรือแก้ไข</li>
                  <li><strong>categories (หมวดหมู่อุปกรณ์):</strong> จะคงอยู่ตามเดิม ไม่ถูกลบหรือแก้ไข</li>
                </ul>
              </div>

              <p className="text-[11px] text-slate-500 italic">
                * ข้อมูลที่ถูกล้างออกจากระบบ Cloud Firestore จะไม่สามารถเรียกคืนได้ เว้นแต่ท่านได้ทำไฟล์สำรอง (Backup DB) ไว้ก่อนหน้า
              </p>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                disabled={isSyncing}
                className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmResetData}
                disabled={isSyncing}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-rose-600/20 active:scale-95 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSyncing ? (
                  <>
                    <RefreshCcw className="h-4 w-4 animate-spin" />
                    <span>กำลังล้างข้อมูล...</span>
                  </>
                ) : (
                  <span>ยืนยันล้างข้อมูลในคลัง</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
