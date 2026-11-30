import React, { useState, useMemo, useEffect } from 'react';
import { Visitor, Supermarket, Order } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  Truck,
  Users,
  Store,
  Phone,
  MapPin,
  UserPlus,
  Search,
  Filter,
  ArrowRightLeft,
  X,
  UserCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  AtSign,
  ShieldCheck,
  Edit2,
  Trash2,
  User,
  Building,
  Check,
  AlertTriangle,
  Clock,
  MessageSquare,
  Copy,
  Wallet,
  ShieldAlert,
  BookOpen,
  ExternalLink,
  Navigation,
  BadgeCheck,
  Building2,
  Sparkles,
  FileText,
  StickyNote,
  FileSpreadsheet,
} from 'lucide-react';
import { getStoreFounderDiscountStatus } from '../../utils/storeDiscount';
import { lazyWithRetry, ModalSuspenseFallback } from '../../lib/chunkReload';

const LocationPickerModal = lazyWithRetry(() =>
  import('../LocationPickerModal').then((m) => ({ default: m.LocationPickerModal }))
);
const SupermarketRegisterModal = lazyWithRetry(() =>
  import('../SupermarketRegisterModal').then((m) => ({ default: m.SupermarketRegisterModal }))
);
const ExcelStoreImportModal = lazyWithRetry(() =>
  import('./ExcelStoreImportModal').then((m) => ({ default: m.ExcelStoreImportModal }))
);
import { AccountLedgerModal } from './AccountLedgerModal';
import { formatPrice } from './helpers';
import { formatPersianDate } from '../../utils/dateUtils';
import { normalizePhone, isValidMobile, MIN_PASSWORD_LENGTH } from '../../context/utils';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export function isPendingExcelStore(shop: Supermarket): boolean {
  return Boolean(shop.import_batch && shop.import_batch.trim() !== '' && !shop.activated_at);
}

interface TeamTabProps {
  visitors: Visitor[];
  supermarkets: Supermarket[];
  orders: Order[];
  initialStoreStatusFilter?: 'all' | 'active' | 'inactive' | 'pending';
  onNavigateToFinancialAccount?: (profileId: string) => void;
}

export const TeamTab: React.FC<TeamTabProps> = ({
  visitors,
  supermarkets,
  orders,
  initialStoreStatusFilter,
  onNavigateToFinancialAccount,
}) => {
  const {
    currentUser,
    createStaffAccount,
    updateSupermarket,
    deleteSupermarket,
    toggleSupermarketApproval,
    updateVisitor,
    deleteVisitor,
    resetSupermarketPassword,
    resetVisitorPassword,
    refreshData,
    invoiceSettings,
    adminProfile,
    financialAccounts,
    activateFinancialAccount,
    deactivateFinancialAccount,
    getAccountSummary,
    showToast,
    adminNotesMap,
    updateAdminNote,
  } = useApp();
  const [selectedVisitorFilter, setSelectedVisitorFilter] = useState<string | null>(null);
  const [storeSearchTerm, setStoreSearchTerm] = useState('');
  const [storeStatusFilter, setStoreStatusFilter] = useState<'all' | 'active' | 'inactive' | 'pending'>(initialStoreStatusFilter || 'all');
  const [customerGroupTab, setCustomerGroupTab] = useState<'self' | 'excel'>('self');

  // Customer selection & bulk actions state
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const [selectedVisitorForLedger, setSelectedVisitorForLedger] = useState<string | null>(null);
  const [activatingVisitorId, setActivatingVisitorId] = useState<string | null>(null);
  const [activatingCreditLimit, setActivatingCreditLimit] = useState<number | ''>(50000000);
  const [isActivatingAccount, setIsActivatingAccount] = useState(false);
  const [deactivatingAccountModal, setDeactivatingAccountModal] = useState<{ id: string; name: string } | null>(null);
  const [deactivateAccountReason, setDeactivateAccountReason] = useState('');
  const [isDeactivatingAccount, setIsDeactivatingAccount] = useState(false);

  useEffect(() => {
    if (initialStoreStatusFilter) {
      setStoreStatusFilter(initialStoreStatusFilter);
    }
  }, [initialStoreStatusFilter]);

  // Approval Modals State
  const [approvingStoreModal, setApprovingStoreModal] = useState<Supermarket | null>(null);
  const [rejectingStoreModal, setRejectingStoreModal] = useState<Supermarket | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  // Store Verification Modal State
  const [verifyingStoreModal, setVerifyingStoreModal] = useState<Supermarket | null>(null);
  const [verificationTypeChoice, setVerificationTypeChoice] = useState<'none' | 'store' | 'bulk_consumer'>('none');
  const [verificationNoteInput, setVerificationNoteInput] = useState('');
  const [isProcessingVerification, setIsProcessingVerification] = useState(false);

  const [smsNotificationModal, setSmsNotificationModal] = useState<{
    store: Supermarket;
    phone: string;
    name: string;
    smsText: string;
  } | null>(null);
  const [isProcessingApproval, setIsProcessingApproval] = useState(false);

  const [isRegisterStoreModalOpen, setIsRegisterStoreModalOpen] = useState(false);
  const [isExcelStoreImportOpen, setIsExcelStoreImportOpen] = useState(false);
  const [togglingStoreId, setTogglingStoreId] = useState<string | null>(null);
  const [togglingVisitorId, setTogglingVisitorId] = useState<string | null>(null);
  const [toastNotification, setToastNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Auto-dismiss toast notification after 4 seconds
  useEffect(() => {
    if (!toastNotification) return;
    const timer = setTimeout(() => {
      setToastNotification(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toastNotification]);

  // Password Reset State
  const [resettingPerson, setResettingPerson] = useState<{
    id: string;
    name: string;
    type: 'supermarket' | 'visitor';
    username?: string;
  } | null>(null);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetPasswordError, setResetPasswordError] = useState<string | null>(null);
  const [temporaryPasswordModal, setTemporaryPasswordModal] = useState<{
    personName: string;
    temporaryPassword: string;
    username?: string;
  } | null>(null);
  const [hasCopiedPassword, setHasCopiedPassword] = useState(false);

  const handleConfirmResetPassword = async () => {
    if (!resettingPerson) return;
    setIsResettingPassword(true);
    setResetPasswordError(null);
    try {
      const res = resettingPerson.type === 'supermarket'
        ? await resetSupermarketPassword(resettingPerson.id)
        : await resetVisitorPassword(resettingPerson.id);

      if (res.success) {
        const personName = resettingPerson.name;
        const username = resettingPerson.username;
        const tempPass = res.temporaryPassword;
        setResettingPerson(null);
        if (tempPass) {
          setHasCopiedPassword(false);
          setTemporaryPasswordModal({
            personName,
            temporaryPassword: tempPass,
            username,
          });
        } else {
          setToastNotification({
            type: 'success',
            message: `رمز عبور «${personName}» با موفقیت بازنشانی شد.`,
          });
        }
      } else {
        setResetPasswordError(res.message || 'خطا در بازنشانی رمز عبور');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای غیرمنتظره در بازنشانی رمز عبور';
      setResetPasswordError(msg);
    } finally {
      setIsResettingPassword(false);
    }
  };

  // Admin Self Change Password State
  const [isAdminChangePasswordOpen, setIsAdminChangePasswordOpen] = useState(false);
  const [adminCurrentPassword, setAdminCurrentPassword] = useState('');
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [isAdminChangingPass, setIsAdminChangingPass] = useState(false);
  const [adminChangePassError, setAdminChangePassError] = useState<string | null>(null);
  const [adminChangePassSuccess, setAdminChangePassSuccess] = useState<string | null>(null);

  const handleAdminChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminChangePassError(null);
    setAdminChangePassSuccess(null);

    const cleanCurrent = adminCurrentPassword.trim();
    const cleanPass = adminNewPassword.trim();
    const cleanConfirm = adminConfirmPassword.trim();

    if (!cleanCurrent) {
      setAdminChangePassError('لطفاً رمز عبور فعلی خود را وارد نمایید.');
      return;
    }
    if (!cleanPass) {
      setAdminChangePassError('لطفاً رمز عبور جدید را وارد نمایید.');
      return;
    }
    if (cleanPass.length < MIN_PASSWORD_LENGTH) {
      setAdminChangePassError(`رمز عبور جدید باید حداقل ${MIN_PASSWORD_LENGTH} کاراکتر باشد.`);
      return;
    }
    if (cleanPass !== cleanConfirm) {
      setAdminChangePassError('رمز عبور جدید با تکرار آن مطابقت ندارد.');
      return;
    }

    setIsAdminChangingPass(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const phone = normalizePhone(currentUser.phone);
        const email = `${phone}@babolpakhsh.internal`;

        // 1. Verify current password
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          email,
          password: cleanCurrent,
        });

        if (verifyErr) {
          setAdminChangePassError('رمز عبور فعلی نادرست است.');
          setIsAdminChangingPass(false);
          return;
        }

        // 2. Update to new password
        const { error: updateErr } = await supabase.auth.updateUser({
          password: cleanPass,
        });

        if (updateErr) {
          setAdminChangePassError(updateErr.message || 'خطا در بروزرسانی رمز عبور.');
          setIsAdminChangingPass(false);
          return;
        }
      }

      setAdminChangePassSuccess('رمز عبور مدیر با موفقیت تغییر یافت.');
      setAdminCurrentPassword('');
      setAdminNewPassword('');
      setAdminConfirmPassword('');
      setTimeout(() => {
        setIsAdminChangePasswordOpen(false);
        setAdminChangePassSuccess(null);
      }, 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای غیرمنتظره در تغییر رمز عبور';
      setAdminChangePassError(msg);
    } finally {
      setIsAdminChangingPass(false);
    }
  };

  // Edit Visitor State
  const [editingVisitor, setEditingVisitor] = useState<Visitor | null>(null);
  const [visitorEditForm, setVisitorEditForm] = useState<{
    name: string;
    phone: string;
    region: string;
    username: string;
    is_active: boolean;
  }>({
    name: '',
    phone: '',
    region: '',
    username: '',
    is_active: true,
  });
  const [isUpdatingVisitor, setIsUpdatingVisitor] = useState(false);
  const [editVisitorError, setEditVisitorError] = useState<string | null>(null);
  const [editVisitorSuccess, setEditVisitorSuccess] = useState<string | null>(null);

  // Delete Visitor State
  const [deletingVisitor, setDeletingVisitor] = useState<Visitor | null>(null);
  const [isDeletingVisitor, setIsDeletingVisitor] = useState(false);
  const [deleteVisitorError, setDeleteVisitorError] = useState<string | null>(null);

  // Edit Supermarket State
  const [editingSupermarket, setEditingSupermarket] = useState<Supermarket | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    owner: string;
    phone: string;
    address: string;
    assigned_visitor_id: string;
    username: string;
    is_active: boolean;
    latitude?: number | null;
    longitude?: number | null;
    admin_note?: string;
  }>({
    name: '',
    owner: '',
    phone: '',
    address: '',
    assigned_visitor_id: '',
    username: '',
    is_active: true,
    latitude: null,
    longitude: null,
    admin_note: '',
  });
  const [expandedStoreNotes, setExpandedStoreNotes] = useState<Record<string, boolean>>({});
  const toggleStoreNote = (storeId: string) => {
    setExpandedStoreNotes((prev) => ({
      ...prev,
      [storeId]: !prev[storeId],
    }));
  };
  const [isEditLocationModalOpen, setIsEditLocationModalOpen] = useState(false);
  const [isUpdatingSupermarket, setIsUpdatingSupermarket] = useState(false);
  const [editSupermarketError, setEditSupermarketError] = useState<string | null>(null);
  const [editSupermarketSuccess, setEditSupermarketSuccess] = useState<string | null>(null);

  // Delete Supermarket State
  const [deletingSupermarket, setDeletingSupermarket] = useState<Supermarket | null>(null);
  const [isDeletingSupermarket, setIsDeletingSupermarket] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Check if invoice or order was previously issued for the supermarket being deleted
  const supermarketOrdersCount = useMemo(() => {
    if (!deletingSupermarket) return 0;
    return orders.filter((o) => o.supermarket_id === deletingSupermarket.id).length;
  }, [deletingSupermarket, orders]);

  const supermarketHasInvoices = supermarketOrdersCount > 0;

  // Check dependent stores and orders for the visitor being deleted
  const visitorSupermarketsCount = useMemo(() => {
    if (!deletingVisitor) return 0;
    return supermarkets.filter((s) => s.assigned_visitor_id === deletingVisitor.id).length;
  }, [deletingVisitor, supermarkets]);

  const visitorOrdersCount = useMemo(() => {
    if (!deletingVisitor) return 0;
    return orders.filter((o) => o.assigned_visitor_id === deletingVisitor.id).length;
  }, [deletingVisitor, orders]);

  const visitorHasInvoices = visitorOrdersCount > 0;

  // Staff Account Creation State
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [isSubmittingStaff, setIsSubmittingStaff] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffSuccess, setStaffSuccess] = useState<string | null>(null);
  const [staffForm, setStaffForm] = useState<{
    name: string;
    phone: string;
    role: 'admin' | 'warehouse' | 'visitor';
    region: string;
    password: string;
  }>({
    name: '',
    phone: '',
    role: 'visitor',
    region: '',
    password: '',
  });

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);
    setStaffSuccess(null);

    const name = staffForm.name.trim();
    const cleanPhone = normalizePhone(staffForm.phone);
    const role = staffForm.role;
    const region = staffForm.region.trim();
    const password = staffForm.password.trim();

    if (!name) {
      setStaffError('لطفاً نام و نام خانوادگی عضو تیم را وارد کنید.');
      return;
    }
    if (!cleanPhone || !isValidMobile(cleanPhone)) {
      setStaffError('لطفاً شماره موبایل معتبر ۱۱ رقمی وارد کنید (نمونه: ۰۹۱۲۳۴۵۶۷۸۹).');
      return;
    }
    if (role === 'visitor' && !region) {
      setStaffError('لطفاً منطقه فعالیت ویزیتور را مشخص کنید.');
      return;
    }
    if (!password) {
      setStaffError('لطفاً رمز عبور را وارد کنید.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setStaffError(`رمز عبور باید حداقل ${MIN_PASSWORD_LENGTH} کاراکتر باشد.`);
      return;
    }

    setIsSubmittingStaff(true);
    try {
      const res = await createStaffAccount({
        name,
        phone: cleanPhone,
        role,
        region: role === 'visitor' ? region : undefined,
        password,
      });

      if (!res.success) {
        setStaffError(res.error || 'خطا در ایجاد حساب کاربری.');
      } else {
        const successMsg = `حساب با شماره ورود ${res.username || cleanPhone} ساخته شد.`;
        setStaffSuccess(successMsg);
        setTimeout(() => {
          setIsAddStaffOpen(false);
          setStaffForm({
            name: '',
            phone: '',
            role: 'visitor',
            region: '',
            password: '',
          });
          setStaffSuccess(null);
        }, 1500);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای پیش‌بینی نشده در ساخت حساب';
      setStaffError(msg);
    } finally {
      setIsSubmittingStaff(false);
    }
  };

  // Open Edit Supermarket Modal
  const handleOpenEditSupermarket = (shop: Supermarket) => {
    setEditingSupermarket(shop);
    setEditForm({
      name: shop.name,
      owner: shop.owner,
      phone: shop.phone,
      address: shop.address,
      assigned_visitor_id: shop.assigned_visitor_id || '',
      username: shop.username || '',
      is_active: shop.is_active ?? true,
      latitude: typeof shop.latitude === 'number' ? shop.latitude : null,
      longitude: typeof shop.longitude === 'number' ? shop.longitude : null,
      admin_note: adminNotesMap[shop.id] ?? shop.admin_note ?? '',
    });
    setEditSupermarketError(null);
    setEditSupermarketSuccess(null);
  };

  // Submit Edit Supermarket
  const handleUpdateSupermarketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupermarket) return;

    if (!editForm.name.trim()) {
      setEditSupermarketError('نام فروشگاه الزامی است.');
      return;
    }
    if (!editForm.owner.trim()) {
      setEditSupermarketError('نام صاحب فروشگاه الزامی است.');
      return;
    }
    if (!editForm.phone.trim()) {
      setEditSupermarketError('شماره تماس الزامی است.');
      return;
    }
    if (!editForm.address.trim()) {
      setEditSupermarketError('آدرس فروشگاه الزامی است.');
      return;
    }

    setIsUpdatingSupermarket(true);
    setEditSupermarketError(null);
    setEditSupermarketSuccess(null);

    try {
      const res = await updateSupermarket(editingSupermarket.id, {
        name: editForm.name,
        owner: editForm.owner,
        phone: editForm.phone,
        address: editForm.address,
        assigned_visitor_id: editForm.assigned_visitor_id,
        username: editForm.username,
        is_active: editForm.is_active,
        latitude: editForm.latitude,
        longitude: editForm.longitude,
        admin_note: editForm.admin_note,
      });

      if (res.success) {
        setEditSupermarketSuccess(res.message);
        setTimeout(() => {
          setEditingSupermarket(null);
          setEditSupermarketSuccess(null);
        }, 1200);
      } else {
        setEditSupermarketError(res.message);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای ناشناخته در ویرایش مشتری';
      setEditSupermarketError(msg);
    } finally {
      setIsUpdatingSupermarket(false);
    }
  };

  // Confirm Delete Supermarket
  const handleDeleteSupermarketConfirm = async () => {
    if (!deletingSupermarket) return;
    setIsDeletingSupermarket(true);
    setDeleteError(null);

    try {
      const res = await deleteSupermarket(deletingSupermarket.id);
      if (res.success) {
        setToastNotification({
          type: 'success',
          message: `فروشگاه «${deletingSupermarket.name}» با موفقیت حذف گردید.`,
        });
        setDeletingSupermarket(null);
      } else {
        setDeleteError(res.message);
        setToastNotification({
          type: 'error',
          message: res.message || 'خطا در حذف مشتری.',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطای ناشناخته در حذف مشتری';
      setDeleteError(msg);
      setToastNotification({
        type: 'error',
        message: msg,
      });
    } finally {
      setIsDeletingSupermarket(false);
    }
  };

  // Toggle selection for a single supermarket
  const handleToggleSelectStore = (storeId: string) => {
    setSelectedStoreIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  // Toggle selection for all currently filtered supermarkets
  const handleToggleSelectAllStores = () => {
    if (filteredSupermarkets.length === 0) return;
    const allFilteredIds = filteredSupermarkets.map((s) => s.id);
    const isAllSelected = allFilteredIds.every((id) => selectedStoreIds.includes(id));
    if (isAllSelected) {
      const filteredSet = new Set(allFilteredIds);
      setSelectedStoreIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const next = new Set(selectedStoreIds);
      allFilteredIds.forEach((id) => next.add(id));
      setSelectedStoreIds(Array.from(next));
    }
  };

  // Clear all selections
  const handleClearStoreSelection = () => {
    setSelectedStoreIds([]);
  };

  // Bulk Delete Execution
  const handleBulkDeleteStoresConfirm = async () => {
    if (selectedStoreIds.length === 0) return;
    setIsBulkDeleting(true);
    setBulkDeleteProgress({ current: 0, total: selectedStoreIds.length });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < selectedStoreIds.length; i++) {
      const id = selectedStoreIds[i];
      setBulkDeleteProgress({ current: i + 1, total: selectedStoreIds.length });
      try {
        const res = await deleteSupermarket(id);
        if (res.success) {
          successCount++;
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }

    setIsBulkDeleting(false);
    setIsBulkDeleteModalOpen(false);
    setSelectedStoreIds([]);

    if (successCount > 0) {
      setToastNotification({
        type: 'success',
        message: `${successCount.toLocaleString('fa-IR')} فروشگاه با موفقیت حذف گردید.` + (failCount > 0 ? ` (${failCount.toLocaleString('fa-IR')} مورد با خطا مواجه شد)` : ''),
      });
      refreshData();
    } else if (failCount > 0) {
      setToastNotification({
        type: 'error',
        message: `خطا در حذف ${failCount.toLocaleString('fa-IR')} فروشگاه انتخاب‌شده.`,
      });
    }
  };

  // Visitor Edit & Delete Handlers
  const handleStartEditVisitor = (visitor: Visitor) => {
    setEditingVisitor(visitor);
    setVisitorEditForm({
      name: visitor.name || '',
      phone: visitor.phone || '',
      region: visitor.region || '',
      username: visitor.username || '',
      is_active: visitor.is_active ?? true,
    });
    setEditVisitorError(null);
    setEditVisitorSuccess(null);
  };

  const handleSaveVisitorEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVisitor) return;

    if (!visitorEditForm.name.trim()) {
      setEditVisitorError('لطفاً نام و نام خانوادگی ویزیتور را وارد نمایید.');
      return;
    }
    if (!visitorEditForm.phone.trim()) {
      setEditVisitorError('لطفاً شماره همراه ویزیتور را وارد نمایید.');
      return;
    }

    setIsUpdatingVisitor(true);
    setEditVisitorError(null);
    setEditVisitorSuccess(null);

    try {
      const res = await updateVisitor(editingVisitor.id, {
        name: visitorEditForm.name.trim(),
        phone: visitorEditForm.phone.trim(),
        region: visitorEditForm.region.trim(),
        username: visitorEditForm.username.trim(),
        is_active: visitorEditForm.is_active,
      });

      if (res.success) {
        setEditVisitorSuccess('مشخصات ویزیتور با موفقیت بروزرسانی شد.');
        setTimeout(() => {
          setEditingVisitor(null);
          setEditVisitorSuccess(null);
        }, 1200);
      } else {
        setEditVisitorError(res.message || 'خطا در ویرایش ویزیتور');
      }
    } catch (err: unknown) {
      setEditVisitorError('خطایی در فرایند بروزرسانی ویزیتور رخ داد.');
    } finally {
      setIsUpdatingVisitor(false);
    }
  };

  const handleConfirmDeleteVisitor = async () => {
    if (!deletingVisitor) return;
    setIsDeletingVisitor(true);
    setDeleteVisitorError(null);

    try {
      const res = await deleteVisitor(deletingVisitor.id);
      if (res.success) {
        setToastNotification({
          type: 'success',
          message: `ویزیتور «${deletingVisitor.name}» با موفقیت حذف گردید.`,
        });
        setDeletingVisitor(null);
      } else {
        setDeleteVisitorError(res.message || 'خطا در حذف ویزیتور');
        setToastNotification({
          type: 'error',
          message: res.message || 'خطا در حذف ویزیتور.',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطایی در فرایند حذف ویزیتور به وجود آمد.';
      setDeleteVisitorError(msg);
      setToastNotification({
        type: 'error',
        message: msg,
      });
    } finally {
      setIsDeletingVisitor(false);
    }
  };

  // Quick Toggle Visitor Active Access
  const handleToggleVisitorActive = async (visitor: Visitor) => {
    setTogglingVisitorId(visitor.id);
    const newStatus = visitor.is_active === false;
    try {
      const res = await updateVisitor(visitor.id, {
        is_active: newStatus,
      });
      if (res.success) {
        setToastNotification({
          type: 'success',
          message: newStatus
            ? `دسترسی ویزیتور «${visitor.name}» فعال شد.`
            : `دسترسی ویزیتور «${visitor.name}» غیرفعال گردید.`,
        });
      } else {
        setToastNotification({
          type: 'error',
          message: res.message || 'خطا در تغییر وضعیت دسترسی ویزیتور.',
        });
      }
    } catch {
      setToastNotification({
        type: 'error',
        message: 'خطا در تغییر وضعیت دسترسی ویزیتور.',
      });
    } finally {
      setTogglingVisitorId(null);
      setTimeout(() => setToastNotification(null), 3500);
    }
  };

  // Quick Toggle Supermarket Approval / Active Check
  const handleToggleApproval = async (shop: Supermarket) => {
    setTogglingStoreId(shop.id);
    try {
      const res = await toggleSupermarketApproval(shop.id, shop.is_active !== false);
      if (res.success) {
        setToastNotification({
          type: 'success',
          message: res.newStatus
            ? `دسترسی فروشگاه «${shop.name}» تایید شد و می‌تواند وارد سامانه شود.`
            : `دسترسی فروشگاه «${shop.name}» به سامانه غیرفعال گردید.`,
        });
      } else {
        setToastNotification({
          type: 'error',
          message: res.message,
        });
      }
    } catch {
      setToastNotification({
        type: 'error',
        message: 'خطا در تغییر وضعیت تایید فروشگاه.',
      });
    } finally {
      setTogglingStoreId(null);
      setTimeout(() => setToastNotification(null), 3500);
    }
  };

  const handleUpdateFounderDiscount = async (shop: Supermarket, enabled: boolean, percent: number | null = null) => {
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.rpc('admin_set_store_founder_discount', {
          p_store_id: shop.id,
          p_enabled: enabled,
          p_percent: percent,
        });

        if (error) {
          setToastNotification({
            type: 'error',
            message: error.message || 'خطا در تغییر وضعیت تخفیف طرح آغازین.',
          });
        } else {
          const res = data as { success: boolean; message: string };
          setToastNotification({
            type: res.success !== false ? 'success' : 'error',
            message: res.message || 'وضعیت تخفیف طرح آغازین با موفقیت به‌روزرسانی شد.',
          });
          refreshData();
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطا در به‌روزرسانی تخفیف طرح آغازین.';
      setToastNotification({ type: 'error', message: msg });
    } finally {
      setTimeout(() => setToastNotification(null), 3500);
    }
  };

  // Admin Set Store Approval (pending -> approved | rejected)
  const handleAdminSetStoreApproval = async (
    shop: Supermarket,
    status: 'approved' | 'rejected',
    note?: string
  ) => {
    setIsProcessingApproval(true);
    try {
      if (isSupabaseConfigured && supabase) {
        let rpcOk = false;
        try {
          const { data, error } = await supabase.rpc('admin_set_store_approval', {
            p_store_id: shop.id,
            p_status: status,
            p_note: note ? note.trim() : null,
          });

          if (!error && (data as any)?.success !== false) {
            rpcOk = true;
          } else {
            console.warn('RPC admin_set_store_approval returned error, attempting direct update:', error || data);
          }
        } catch (rpcErr) {
          console.warn('RPC admin_set_store_approval threw exception, attempting direct update:', rpcErr);
        }

        // Direct table update fallback if RPC had issue
        if (!rpcOk) {
          const { error: smErr } = await supabase
            .from('supermarkets')
            .update({
              is_active: status === 'approved',
            })
            .eq('id', shop.id);

          if (smErr) {
            console.error('Direct supermarket approval update failed:', smErr);
            setToastNotification({
              type: 'error',
              message: smErr.message || 'خطا در ثبت وضعیت تایید فروشگاه.',
            });
            // Still close modal to not leave admin stuck in unclosable state
            setApprovingStoreModal(null);
            setRejectingStoreModal(null);
            return;
          }

          // Also synchronize active flag on profiles table
          await supabase
            .from('profiles')
            .update({ is_active: status === 'approved' })
            .eq('id', shop.id);
        }

        const realMsg =
          status === 'approved'
            ? `حساب فروشگاه «${shop.name}» با موفقیت تایید شد.`
            : `درخواست فروشگاه «${shop.name}» رد شد.`;
        setToastNotification({
          type: 'success',
          message: realMsg,
        });
      } else {
        setToastNotification({
          type: 'success',
          message:
            status === 'approved'
              ? `حساب فروشگاه «${shop.name}» با موفقیت تایید شد.`
              : `درخواست فروشگاه «${shop.name}» رد شد.`,
        });
      }

      await refreshData();

      // Close approval modals
      setApprovingStoreModal(null);
      setRejectingStoreModal(null);
      setRejectNote('');

      if (status === 'approved') {
        const brandName = invoiceSettings?.brand_name || 'بارفروش';
        const defaultSms = `حساب فروشگاه شما در ${brandName} تایید شد. اکنون می‌توانید سفارش ثبت کنید.`;
        setSmsNotificationModal({
          store: shop,
          phone: shop.phone,
          name: shop.name,
          smsText: defaultSms,
        });
      }
    } catch (err: any) {
      setToastNotification({
        type: 'error',
        message: err instanceof Error ? err.message : 'خطای پیش‌بینی نشده در تغییر وضعیت تایید.',
      });
    } finally {
      setIsProcessingApproval(false);
      setTimeout(() => setToastNotification(null), 4000);
    }
  };

  // Admin Set Store Verification (none | store | bulk_consumer)
  const handleAdminSetStoreVerification = async (
    shop: Supermarket,
    newType: 'none' | 'store' | 'bulk_consumer',
    noteText?: string
  ) => {
    setIsProcessingVerification(true);
    try {
      const typeLabel =
        newType === 'store'
          ? 'فروشگاه'
          : newType === 'bulk_consumer'
          ? 'مصرف‌کننده عمده'
          : 'احراز نشده';

      if (isSupabaseConfigured && supabase) {
        let rpcOk = false;
        try {
          const { data, error } = await supabase.rpc('admin_set_store_verification', {
            p_store_id: shop.id,
            p_type: newType,
            p_note: noteText?.trim() || null,
          });

          if (!error && (data as any)?.success !== false) {
            rpcOk = true;
          } else {
            console.warn('RPC admin_set_store_verification returned error or was not found, falling back to direct update:', error || data);
          }
        } catch (rpcErr) {
          console.warn('RPC admin_set_store_verification call threw, falling back to direct update:', rpcErr);
        }

        if (!rpcOk) {
          // Direct fallback update
          const { error: updErr } = await supabase
            .from('supermarkets')
            .update({
              verification_type: newType,
              verified_at: newType !== 'none' ? new Date().toISOString() : null,
              verified_by: newType !== 'none' ? (currentUser?.name || 'مدیر سیستم') : null,
              verification_note: noteText?.trim() || null,
            })
            .eq('id', shop.id);

          if (updErr) {
            console.error('Direct fallback update for verification failed:', updErr);
            throw updErr;
          }
        }
      }

      // Also update local store state
      await updateSupermarket(shop.id, {
        verification_type: newType,
        verified_at: newType !== 'none' ? new Date().toISOString() : null,
        verified_by: newType !== 'none' ? (currentUser?.name || 'مدیر سیستم') : null,
        verification_note: noteText?.trim() || null,
      });

      await refreshData();

      setVerifyingStoreModal(null);
      setVerificationNoteInput('');

      setToastNotification({
        type: 'success',
        message: `وضعیت احراز هویت «${shop.name}» با موفقیت به «${typeLabel}» تغییر یافت.`,
      });
    } catch (err: any) {
      setToastNotification({
        type: 'error',
        message: err instanceof Error ? err.message : 'خطا در ثبت وضعیت احراز هویت.',
      });
    } finally {
      setIsProcessingVerification(false);
      setTimeout(() => setToastNotification(null), 4000);
    }
  };

  const excelStores = useMemo(
    () => supermarkets.filter(isPendingExcelStore),
    [supermarkets]
  );
  const registeredStores = useMemo(
    () => supermarkets.filter((s) => !isPendingExcelStore(s)),
    [supermarkets]
  );

  const currentGroupStores = useMemo(
    () => (customerGroupTab === 'excel' ? excelStores : registeredStores),
    [customerGroupTab, excelStores, registeredStores]
  );

  const pendingStoresCount = useMemo(() => {
    return currentGroupStores.filter((s) => s.approval_status === 'pending').length;
  }, [currentGroupStores]);

  const activeStoresCount = useMemo(() => {
    return currentGroupStores.filter(
      (s) => s.is_active !== false && s.approval_status !== 'pending' && s.approval_status !== 'rejected'
    ).length;
  }, [currentGroupStores]);

  const inactiveStoresCount = useMemo(() => {
    return currentGroupStores.filter(
      (s) => s.is_active === false || s.approval_status === 'rejected'
    ).length;
  }, [currentGroupStores]);

  // Filtered supermarkets based on visitor click, search term, and approval status
  const filteredSupermarkets = useMemo(() => {
    const filtered = currentGroupStores.filter((shop) => {
      if (selectedVisitorFilter) {
        if (selectedVisitorFilter === 'direct') {
          if (shop.assigned_visitor_id && shop.assigned_visitor_id !== 'direct') {
            return false;
          }
        } else if (shop.assigned_visitor_id !== selectedVisitorFilter) {
          return false;
        }
      }
      if (storeStatusFilter === 'pending' && shop.approval_status !== 'pending') {
        return false;
      }
      if (storeStatusFilter === 'inactive' && shop.is_active !== false && shop.approval_status !== 'rejected') {
        return false;
      }
      if (
        storeStatusFilter === 'active' &&
        (shop.is_active === false || shop.approval_status === 'pending' || shop.approval_status === 'rejected')
      ) {
        return false;
      }
      if (storeSearchTerm.trim()) {
        const term = storeSearchTerm.toLowerCase().trim();
        const matchName = shop.name.toLowerCase().includes(term);
        const matchOwner = shop.owner.toLowerCase().includes(term);
        const matchAddress = shop.address.toLowerCase().includes(term);
        const matchPhone = shop.phone.includes(term);
        if (!matchName && !matchOwner && !matchAddress && !matchPhone) return false;
      }
      return true;
    });

    // Sort descending by created_at: newest/last registered at the top (صدر لیست), oldest (#1) at the bottom (انتها و پایین لیست)
    return filtered.sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      return b.id.localeCompare(a.id);
    });
  }, [currentGroupStores, selectedVisitorFilter, storeStatusFilter, storeSearchTerm]);

  // شماره‌گذاری ترتیبی و پویا برای تمام فروشگاه‌های ثبت‌نامی (مشتریان)
  // ۱. بر اساس تاریخ ثبت نام مرتب می‌شوند (قدیمی‌ترین = مشتری شماره ۱، موارد بعدی یکی‌یکی اضافه می‌شوند)
  // ۲. در صورت حذف هر مشتری، شماره بقیه به صورت خودکار و پیوسته به‌روزرسانی می‌شود (بدون پرش عددی)
  const storeIndexMap = useMemo(() => {
    const sorted = [...supermarkets].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (timeA !== timeB) return timeA - timeB;
      return a.id.localeCompare(b.id);
    });
    const map = new Map<string, number>();
    sorted.forEach((s, idx) => {
      map.set(s.id, idx + 1);
    });
    return map;
  }, [supermarkets]);

  const pendingApprovalsCount = useMemo(() => {
    return supermarkets.filter((s) => s.is_active === false).length;
  }, [supermarkets]);

  const activeFilteredVisitor = visitors.find((v) => v.id === selectedVisitorFilter);

  return (
    <div className="space-y-4">
      {/* Toast Notification Banner (High-Contrast & Bright) */}
      {toastNotification && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center justify-between shadow-xl animate-in fade-in duration-200 border ${
            toastNotification.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-400 shadow-emerald-950/40'
              : 'bg-rose-600 text-white border-rose-400 shadow-rose-950/40'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toastNotification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-100 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-100 shrink-0" />
            )}
            <span className="text-white text-xs sm:text-sm font-black leading-relaxed">{toastNotification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastNotification(null)}
            className="text-white/80 hover:text-white p-1 hover:bg-black/15 rounded-xl transition cursor-pointer shrink-0"
            title="بستن پیام"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2-Column Grid: Left Visitors Team, Right Supermarkets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Visitors Column */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center border border-blue-500/30">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">تیم ویزیتورها و ناوگان مویرگی</h3>
                <p className="text-xs text-slate-400 mt-0.5">{visitors.length} ویزیتور فعال</p>
              </div>
            </div>

            {/* Management Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdminChangePassError(null);
                  setAdminChangePassSuccess(null);
                  setIsAdminChangePasswordOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 text-xs font-bold transition border border-slate-700 cursor-pointer"
                title="تغییر رمز عبور ورود خود مدیر"
              >
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">تغییر رمز مدیر</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStaffError(null);
                  setStaffSuccess(null);
                  setIsAddStaffOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-blue-600/30 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ افزودن عضو تیم</span>
              </button>
            </div>
          </div>

          {/* Visitor Cards & Direct Channel */}
          <div className="space-y-3">
            {/* Direct Purchase Channel Card */}
            {(() => {
              const directStores = supermarkets.filter(
                (s) => s.assigned_visitor_id === 'direct' || !s.assigned_visitor_id
              );
              const directOrders = orders.filter(
                (o) =>
                  o.assigned_visitor_id === 'direct' ||
                  !o.assigned_visitor_id ||
                  o.visitor_name?.includes('مستقیم')
              );
              const isSelected = selectedVisitorFilter === 'direct';

              return (
                <div
                  className={`p-3.5 rounded-xl border transition shadow-xs ${
                    isSelected
                      ? 'bg-amber-950/40 border-amber-500/60'
                      : 'bg-slate-950 border-amber-800/40 hover:border-amber-700/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-amber-300">
                          {adminProfile?.business_title?.trim() || invoiceSettings?.brand_name?.trim() || 'دفتر پخش مرکزی'} (خرید مستقیم)
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-900/50 text-amber-300 border border-amber-800/50 font-bold">
                          فروش بدون واسطه ویزیتور
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">مدیریت مستقیم سفارشات توسط دفتر پخش مرکزی</p>
                    </div>

                    <div className="text-left space-y-0.5">
                      <span className="text-xs font-bold text-amber-300">
                        {directStores.length} فروشگاه
                      </span>
                      <p className="text-xs text-slate-400">
                        {directOrders.length} سفارش مستقیم
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-900 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedVisitorFilter(isSelected ? null : 'direct')}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                          : 'bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-800/40'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>
                        {isSelected ? 'حذف فیلتر و نمایش همه' : 'مشاهده فروشگاه‌های خرید مستقیم'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {visitors.map((visitor) => {
              const assignedStores = supermarkets.filter((s) => s.assigned_visitor_id === visitor.id);
              const visitorOrders = orders.filter((o) => o.assigned_visitor_id === visitor.id);
              const isSelected = selectedVisitorFilter === visitor.id;
              const visitorAcc = financialAccounts.find((a) => a.profile_id === visitor.id);
              const isAccActive = Boolean(visitorAcc && visitorAcc.is_active);

              return (
                <div
                  key={visitor.id}
                  className={`p-3.5 rounded-xl border transition shadow-xs ${
                    isSelected
                      ? 'bg-blue-950/40 border-blue-500/50'
                      : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-100">{visitor.name}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-md bg-slate-800 text-sky-200 border border-sky-500/50 font-bold inline-flex items-center gap-1 shadow-xs">
                          <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                          <span>منطقه فعالیت: {visitor.region}</span>
                        </span>
                        {visitor.is_active === false ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            غیرفعال
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            فعال
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400 font-mono text-xs shrink-0">
                          {visitor.phone}
                        </span>
                      </div>
                    </div>

                    <div className="text-left space-y-0.5">
                      <span className="text-xs font-bold text-slate-200">
                        {assignedStores.length} فروشگاه
                      </span>
                      <p className="text-xs text-slate-400">
                        {visitorOrders.length} سفارش جاری
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-900 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedVisitorFilter(isSelected ? null : visitor.id)
                      }
                      className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-900 hover:bg-slate-800 text-blue-400 border border-slate-800'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>
                        {isSelected ? 'حذف فیلتر و نمایش همه' : 'مشاهده فروشگاه‌های این ویزیتور'}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 flex-nowrap">
                      {/* Ledger Account Button (only if active) */}
                      {isAccActive && (
                        <div className="relative group/tooltip inline-flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (onNavigateToFinancialAccount) {
                                onNavigateToFinancialAccount(visitor.id);
                              } else {
                                setSelectedVisitorForLedger(visitor.id);
                              }
                            }}
                            className="w-8.5 h-8.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500 text-indigo-400 hover:text-slate-950 border border-indigo-500/30 hover:border-indigo-400 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-indigo-500/20 group/btn"
                            title="مشاهده حساب دفتری در تب حساب‌های دفتری"
                            aria-label="مشاهده حساب دفتری"
                          >
                            <BookOpen className="w-4.5 h-4.5 text-indigo-400 group-hover/btn:text-slate-950 transition-colors shrink-0" />
                          </button>
                          <div
                            role="tooltip"
                            className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-indigo-300 text-[11px] font-medium border border-indigo-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                          >
                            <span>حساب دفتری</span>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                          </div>
                        </div>
                      )}

                      {/* 1. Password Reset Button */}
                      <div className="relative group/tooltip inline-flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            setResettingPerson({
                              id: visitor.id,
                              name: visitor.name,
                              type: 'visitor',
                              username: visitor.username,
                            });
                            setResetPasswordError(null);
                          }}
                          className="w-8.5 h-8.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 hover:border-amber-400 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-amber-500/20 group/btn"
                          title="بازیابی رمز عبور ویزیتور به 123456"
                          aria-label="بازیابی رمز عبور"
                        >
                          <KeyRound className="w-4.5 h-4.5 text-amber-400 group-hover/btn:text-slate-950 transition-colors shrink-0" />
                        </button>
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-amber-300 text-[11px] font-medium border border-amber-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                        >
                          <span>بازیابی رمز</span>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                        </div>
                      </div>

                      {/* 2. Active Access Toggle Button */}
                      <div className="relative group/tooltip inline-flex items-center justify-center">
                        <button
                          type="button"
                          disabled={togglingVisitorId === visitor.id}
                          onClick={() => handleToggleVisitorActive(visitor)}
                          className={`w-8.5 h-8.5 rounded-xl transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 border ${
                            visitor.is_active !== false
                              ? 'bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border-emerald-500/30 hover:border-emerald-400 shadow-xs hover:shadow-emerald-500/20'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                          }`}
                          title={
                            visitor.is_active !== false
                              ? 'دسترسی فعال (کلیک جهت غیرفعال‌سازی دسترسی)'
                              : 'دسترسی غیرفعال (کلیک جهت فعال‌سازی دسترسی)'
                          }
                          aria-label={visitor.is_active !== false ? 'دسترسی فعال' : 'فعال‌سازی دسترسی'}
                        >
                          {togglingVisitorId === visitor.id ? (
                            <Loader2 className="w-4.5 h-4.5 animate-spin shrink-0" />
                          ) : (
                            <Check className="w-4.5 h-4.5 stroke-[2.5] shrink-0" />
                          )}
                        </button>
                        <div
                          role="tooltip"
                          className={`pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-[11px] font-medium border shadow-2xl backdrop-blur-xs flex items-center gap-1 ${
                            visitor.is_active !== false
                              ? 'text-emerald-300 border-emerald-500/40'
                              : 'text-amber-300 border-amber-500/40'
                          }`}
                        >
                          <span>{visitor.is_active !== false ? 'دسترسی فعال' : 'فعال‌سازی دسترسی'}</span>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                        </div>
                      </div>

                      {/* 3. Edit Visitor Button */}
                      <div className="relative group/tooltip inline-flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => handleStartEditVisitor(visitor)}
                          className="w-8.5 h-8.5 rounded-xl bg-blue-600/15 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/30 hover:border-blue-500 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-blue-500/20"
                          title="ویرایش مشخصات ویزیتور"
                          aria-label="ویرایش"
                        >
                          <Edit2 className="w-4.5 h-4.5 shrink-0" />
                        </button>
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-blue-300 text-[11px] font-medium border border-blue-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                        >
                          <span>ویرایش</span>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                        </div>
                      </div>

                      {/* 4. Delete Visitor Button */}
                      <div className="relative group/tooltip inline-flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingVisitor(visitor);
                            setDeleteVisitorError(null);
                          }}
                          className="w-8.5 h-8.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 hover:border-rose-500 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-rose-500/20"
                          title="حذف ویزیتور"
                          aria-label="حذف"
                        >
                          <Trash2 className="w-4.5 h-4.5 shrink-0" />
                        </button>
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-rose-300 text-[11px] font-medium border border-rose-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                        >
                          <span>حذف</span>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Supermarkets Column */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-4 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center border border-purple-500/30">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">فهرست سوپرمارکت‌های طرف قرارداد</h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs font-bold text-amber-300 bg-amber-950/70 border border-amber-800/60 px-2.5 py-0.5 rounded-lg shadow-xs">
                      مجموع مشتریان: {currentGroupStores.length} فروشگاه
                    </span>
                    <span className="text-xs text-slate-400">
                      (نمایش {filteredSupermarkets.length} از {currentGroupStores.length})
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons for Supermarkets */}
              <div className="flex items-center gap-2">
                {currentUser?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setIsExcelStoreImportOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-emerald-600/30 cursor-pointer"
                    title="ورود گروهی فروشگاه‌ها از فایل اکسل"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>ورود از اکسل</span>
                  </button>
                )}

                {/* Add Store Button */}
                <button
                  type="button"
                  onClick={() => setIsRegisterStoreModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-blue-600/30 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ ثبت فروشگاه جدید</span>
                </button>
              </div>
            </div>

            {/* Customer Group Switcher: Registered vs Excel */}
            <div className="flex items-center gap-1.5 mt-3 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setCustomerGroupTab('self')}
                className={`flex-1 py-1.5 px-3 rounded-lg font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                  customerGroupTab === 'self'
                    ? 'bg-slate-800 text-slate-100 shadow-xs border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <span>ثبت‌نامی ({registeredStores.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setCustomerGroupTab('excel')}
                className={`flex-1 py-1.5 px-3 rounded-lg font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 ${
                  customerGroupTab === 'excel'
                    ? 'bg-emerald-950/70 text-emerald-300 shadow-xs border border-emerald-600/50'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>اکسلی ({excelStores.length})</span>
              </button>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center gap-1.5 mt-2.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs overflow-x-auto">
              {/* If pendingStoresCount > 0: Put pending chip first and highlighted */}
              {pendingStoresCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStoreStatusFilter('pending')}
                  className={`py-1.5 px-3 rounded-lg font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 shrink-0 ${
                    storeStatusFilter === 'pending'
                      ? 'bg-amber-500 text-slate-950 font-black shadow-md border border-amber-400'
                      : 'bg-amber-500/25 text-amber-300 border border-amber-500/50 hover:bg-amber-500/35 animate-pulse'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>در انتظار تایید ({pendingStoresCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStoreStatusFilter('all')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-bold transition cursor-pointer text-center shrink-0 ${
                  storeStatusFilter === 'all'
                    ? 'bg-slate-800 text-slate-100 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                همه ({currentGroupStores.length})
              </button>

              <button
                type="button"
                onClick={() => setStoreStatusFilter('active')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-bold transition cursor-pointer text-center shrink-0 ${
                  storeStatusFilter === 'active'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                دسترسی فعال ({activeStoresCount})
              </button>

              <button
                type="button"
                onClick={() => setStoreStatusFilter('inactive')}
                className={`flex-1 py-1.5 px-2 rounded-lg font-bold transition cursor-pointer text-center shrink-0 ${
                  storeStatusFilter === 'inactive'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                غیرفعال ({inactiveStoresCount})
              </button>

              {/* If pendingStoresCount === 0: Show pending chip in normal position */}
              {pendingStoresCount === 0 && (
                <button
                  type="button"
                  onClick={() => setStoreStatusFilter('pending')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-bold transition cursor-pointer text-center shrink-0 ${
                    storeStatusFilter === 'pending'
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  در انتظار تایید (۰)
                </button>
              )}
            </div>

            {/* Filter banner if active */}
            {activeFilteredVisitor && (
              <div className="mt-3 p-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 text-xs flex items-center justify-between">
                <span className="text-blue-200">
                  در حال نمایش فروشگاه‌های ویزیتور:{' '}
                  <strong>{activeFilteredVisitor.name}</strong> (منطقه فعالیت: {activeFilteredVisitor.region})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedVisitorFilter(null)}
                  className="p-1 text-slate-400 hover:text-slate-100 rounded-md cursor-pointer"
                  title="نمایش همه فروشگاه‌ها"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Store search box */}
            <div className="relative mt-3">
              <Search className="w-4 h-4 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
              <input
                type="text"
                value={storeSearchTerm}
                onChange={(e) => setStoreSearchTerm(e.target.value)}
                placeholder="جستجوی نام فروشگاه، مالک، آدرس یا تلفن..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Bulk Selection Bar */}
            {filteredSupermarkets.length > 0 && (
              <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between gap-2 flex-wrap text-xs">
                <div className="flex items-center gap-2">
                  {(() => {
                    const isAllFilteredSelected =
                      filteredSupermarkets.length > 0 &&
                      filteredSupermarkets.every((s) => selectedStoreIds.includes(s.id));
                    return (
                      <button
                        type="button"
                        onClick={handleToggleSelectAllStores}
                        className="flex items-center gap-1.5 text-slate-300 hover:text-white font-medium cursor-pointer transition select-none"
                      >
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center border transition ${
                            isAllFilteredSelected
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : selectedStoreIds.some((id) => filteredSupermarkets.some((s) => s.id === id))
                              ? 'bg-blue-600/30 border-blue-500 text-blue-300'
                              : 'border-slate-600 bg-slate-900'
                          }`}
                        >
                          {isAllFilteredSelected ? (
                            <Check className="w-3 h-3 stroke-[3]" />
                          ) : selectedStoreIds.some((id) => filteredSupermarkets.some((s) => s.id === id)) ? (
                            <span className="w-2 h-0.5 bg-blue-300 rounded" />
                          ) : null}
                        </div>
                        <span>
                          {isAllFilteredSelected ? 'لغو انتخاب همه' : `انتخاب همه (${filteredSupermarkets.length.toLocaleString('fa-IR')})`}
                        </span>
                      </button>
                    );
                  })()}

                  {selectedStoreIds.length > 0 && (
                    <span className="text-[11px] font-bold text-blue-400 bg-blue-950/60 border border-blue-800/60 px-2 py-0.5 rounded-md">
                      {selectedStoreIds.length.toLocaleString('fa-IR')} فروشگاه انتخاب شده
                    </span>
                  )}
                </div>

                {selectedStoreIds.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsBulkDeleteModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-bold text-xs transition cursor-pointer shadow-xs shadow-rose-600/30"
                      title="حذف گروهی فروشگاه‌های انتخاب‌شده"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف انتخاب‌شده‌ها ({selectedStoreIds.length.toLocaleString('fa-IR')})</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClearStoreSelection}
                      className="px-2 py-1 rounded-lg text-slate-400 hover:text-slate-200 text-[11px] transition cursor-pointer"
                    >
                      پاک کردن انتخاب
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Supermarket Cards List */}
            <div className="space-y-3 mt-3 max-h-[500px] overflow-y-auto pr-1">
              {filteredSupermarkets.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs">
                  {customerGroupTab === 'excel'
                    ? 'مشتری اکسلیِ منتظر ورود وجود ندارد'
                    : 'فروشگاهی مطابق با فیلتر یافت نشد.'}
                </div>
              ) : (
                filteredSupermarkets.map((shop) => {
                  const assignedVisitor = visitors.find((v) => v.id === shop.assigned_visitor_id);
                  const isApproved = shop.is_active !== false;
                  const isTogglingThis = togglingStoreId === shop.id;
                  const shopAcc = financialAccounts.find((a) => a.profile_id === shop.id);
                  const isShopAccActive = Boolean(shopAcc && shopAcc.is_active);
                  const storeIndex = storeIndexMap.get(shop.id) ?? 1;
                  const noteText = (adminNotesMap[shop.id] ?? shop.admin_note ?? '').trim();
                  const hasNote = Boolean(noteText);
                  const isNoteExpanded = Boolean(expandedStoreNotes[shop.id]);
                  const isSelected = selectedStoreIds.includes(shop.id);

                  return (
                    <div
                      key={shop.id}
                      className={`p-3.5 rounded-xl border space-y-2 text-xs transition ${
                        isSelected
                          ? 'bg-blue-950/30 border-blue-500/60 shadow-md ring-1 ring-blue-500/30'
                          : !isApproved
                          ? 'bg-amber-950/20 border-amber-500/40 shadow-sm'
                          : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      {/* Top row: Name with Selection Checkbox + Phone */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {/* Real Selection Checkbox */}
                          <button
                            type="button"
                            onClick={() => handleToggleSelectStore(shop.id)}
                            title={isSelected ? 'لغو انتخاب این فروشگاه' : 'انتخاب این فروشگاه برای عملیات گروهی'}
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition cursor-pointer ${
                              isSelected
                                ? 'bg-blue-600 border-blue-500 text-white shadow-xs hover:bg-blue-500'
                                : 'bg-slate-900 border-slate-700 hover:border-slate-500 text-transparent'
                            }`}
                          >
                            <Check className={`w-3.5 h-3.5 stroke-[3] ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
                          </button>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-black bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono shrink-0 shadow-xs"
                                title={`مشتری شماره ${storeIndex} از کل ${supermarkets.length} مشتری ثبت‌شده`}
                              >
                                #{storeIndex}
                              </span>
                              <p className="font-bold text-sm text-slate-100 truncate">{shop.name}</p>
                              {shop.approval_status === 'pending' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                                  <Clock className="w-3 h-3 text-amber-400" />
                                  <span>در انتظار تایید</span>
                                </span>
                              ) : shop.approval_status === 'rejected' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                  <X className="w-3 h-3 text-rose-400" />
                                  <span>ردشده</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span>تاییدشده</span>
                                </span>
                              )}
                              {/* Verification status indicator badge */}
                              {(() => {
                                const vType = shop.verification_type || 'none';
                                if (vType === 'store') {
                                  return (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                      <BadgeCheck className="w-3 h-3 text-emerald-400" />
                                      <span>فروشگاه</span>
                                    </span>
                                  );
                                }
                                if (vType === 'bulk_consumer') {
                                  return (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                                      <Building2 className="w-3 h-3 text-indigo-400" />
                                      <span>مصرف‌کننده عمده</span>
                                    </span>
                                  );
                                }
                                return (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                                    <span>احراز نشده</span>
                                  </span>
                                );
                              })()}

                              {!isApproved && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950/80 text-rose-300 border border-rose-800/50">
                                  غیرفعال
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1.5 text-slate-400 flex-wrap text-xs">
                              <span>مدیریت: <strong className="text-slate-300 font-semibold">{shop.owner}</strong></span>
                              {shop.created_at && (
                                <span className="text-slate-400 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <span>ثبت‌نام:</span>
                                  <strong className="font-mono text-slate-300">{formatPersianDate(shop.created_at)}</strong>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400 font-mono text-xs shrink-0">
                          {shop.phone}
                        </span>
                      </div>

                      {/* Address & Location */}
                      <div className="flex items-center justify-between gap-2 pt-1 text-slate-400 text-xs flex-wrap">
                        <div className="flex items-start gap-1.5 min-w-0 flex-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="truncate">{shop.address}</span>
                        </div>
                        {typeof shop.latitude === 'number' && typeof shop.longitude === 'number' ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              <span>📍 موقعیت ثبت‌شده</span>
                            </span>
                            <a
                              href={`https://www.google.com/maps?q=${shop.latitude},${shop.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-blue-400 border border-slate-800 text-[10px] font-mono transition"
                              title="مشاهده روی نقشه"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>{shop.latitude.toFixed(4)}, {shop.longitude.toFixed(4)}</span>
                            </a>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 shrink-0">بدون لوکیشن نقشه</span>
                        )}
                      </div>

                      {/* 3 Actions for pending and rejected stores: Approve (dialog), Reject (optional reason dialog), Call (tel: link) */}
                      {(shop.approval_status === 'pending' || shop.approval_status === 'rejected') && (
                        <div className="mt-2 p-2.5 rounded-xl bg-slate-900/95 border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 shadow-inner">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setApprovingStoreModal(shop)}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs transition shadow-sm cursor-pointer"
                              title="تایید حساب کاربری و فعال‌سازی ثبت سفارش"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>تایید حساب</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setRejectingStoreModal(shop);
                                setRejectNote(shop.approval_note || '');
                              }}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-bold text-xs transition cursor-pointer"
                              title="رد درخواست احراز هویت با دلیل اختیاری"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>رد درخواست</span>
                            </button>

                            <a
                              href={`tel:${shop.phone}`}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-blue-400 hover:text-blue-300 text-xs font-mono font-bold transition dir-ltr cursor-pointer"
                              title="تماس مستقیم با فروشگاه"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>تماس</span>
                            </a>
                          </div>

                          {shop.approval_note && (
                            <span className="text-[11px] text-rose-300 bg-rose-950/60 border border-rose-800/40 px-2.5 py-1 rounded-lg">
                              علت رد: {shop.approval_note}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Bottom row: Assigned Visitor + Approval Toggle Button + Edit & Delete Actions */}
                      <div className="mt-2.5 pt-2 border-t border-slate-900 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-400 font-medium">ویزیتور اختصاصی:</span>
                          <select
                            dir="rtl"
                            value={shop.assigned_visitor_id || 'direct'}
                            onChange={async (e) => {
                              const newVisId = e.target.value;
                              const res = await updateSupermarket(shop.id, {
                                assigned_visitor_id: newVisId,
                              });
                              if (!res.success) {
                                setToastNotification({
                                  type: 'error',
                                  message: res.message || 'خطا در تغییر ویزیتور اختصاصی فروشگاه.',
                                });
                              } else {
                                setToastNotification({
                                  type: 'success',
                                  message: 'ویزیتور اختصاصی فروشگاه با موفقیت تغییر یافت.',
                                });
                              }
                            }}
                            className={`rounded-lg pr-2.5 pl-6 py-1 text-xs font-bold border focus:outline-none transition cursor-pointer text-right appearance-none ${
                              shop.assigned_visitor_id === 'direct' || !assignedVisitor
                                ? 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                                : 'bg-slate-900 border-slate-700 text-blue-300'
                            }`}
                            title="تغییر سریع ویزیتور اختصاصی فروشگاه"
                          >
                            <option value="direct" className="bg-slate-900 text-slate-100 py-1.5 px-3">خرید مستقیم از پخش مرکزی (بدون ویزیتور)</option>
                            {visitors.map((v) => (
                              <option key={v.id} value={v.id} className="bg-slate-900 text-slate-100 py-1.5 px-3">
                                {v.name} ({v.region || 'ویزیتور'}) - {v.phone}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Founder Discount 3-Orders Usage Status Badge */}
                          {(() => {
                            const shopFounderStatus = getStoreFounderDiscountStatus(supermarkets, orders, shop.id);
                            const usedFa = shopFounderStatus.usedOrdersCount.toLocaleString('fa-IR');
                            const remainingFa = shopFounderStatus.remainingOrdersCount.toLocaleString('fa-IR');
                            const limitFa = (shopFounderStatus.ordersLimit ?? 3).toLocaleString('fa-IR');

                            return (
                              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[11px] font-medium bg-slate-950/80 border-slate-800/80">
                                <Sparkles className={`w-3 h-3 ${shopFounderStatus.isFounderActive ? 'text-amber-400' : 'text-slate-500'}`} />
                                <span className="text-slate-400 text-[10.5px]">تخفیف طرح آغازین:</span>
                                {shopFounderStatus.isFounderEligible ? (
                                  <span
                                    className={`px-1.5 py-0.5 rounded font-bold text-[10px] border ${
                                      shopFounderStatus.remainingOrdersCount === 0
                                        ? 'bg-slate-800/80 text-slate-400 border-slate-700'
                                        : 'bg-purple-950/80 text-purple-200 border-purple-800/60'
                                    }`}
                                    title={
                                      shopFounderStatus.remainingOrdersCount === 0
                                        ? `هر ${limitFa} بار استفاده شده و تخفیف به پایان رسیده است`
                                        : `${usedFa} از ${limitFa} سفارش استفاده شده، ${remainingFa} سفارش باقی‌مانده`
                                    }
                                  >
                                    {usedFa} از {limitFa} سفارش ({shopFounderStatus.remainingOrdersCount === 0 ? 'پایان‌یافته' : `${remainingFa} مانده`})
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-500">غیرمشمول</span>
                                )}
                                {shopFounderStatus.isFounderEligible && shopFounderStatus.campaignNo != null && (
                                  <span
                                    className="px-1.5 py-0.5 rounded font-bold text-[10px] border bg-slate-900 text-purple-300 border-purple-900/60"
                                    title="دوره‌ای از کمپین که این فروشگاه در آن مشمول شده است"
                                  >
                                    دوره {shopFounderStatus.campaignNo.toLocaleString('fa-IR')}
                                  </span>
                                )}
                                {shopFounderStatus.isFounderEligible ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm(`تخفیف طرح آغازین فروشگاه «${shop.name}» غیرفعال شود؟`)) {
                                        handleUpdateFounderDiscount(shop, false);
                                      }
                                    }}
                                    className="text-[10px] px-1.5 py-0.5 rounded border border-red-900/60 text-red-300 hover:bg-red-950/60 transition cursor-pointer"
                                    title="لغو تخفیف طرح آغازین این فروشگاه"
                                  >
                                    لغو
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateFounderDiscount(shop, true)}
                                    className="text-[10px] px-1.5 py-0.5 rounded border border-purple-700/60 text-purple-200 bg-purple-950/60 hover:bg-purple-900 transition cursor-pointer"
                                    title="فعال‌سازی تخفیف طرح آغازین برای این فروشگاه در دوره جاری کمپین"
                                  >
                                    اعطای تخفیف
                                  </button>
                                )}
                              </div>
                            );
                          })()}

                          {/* Ledger Account Button (only if active) */}
                          {isShopAccActive && (
                            <div className="relative group/tooltip inline-flex items-center justify-center">
                              <button
                                type="button"
                                onClick={() => {
                                  if (onNavigateToFinancialAccount) {
                                    onNavigateToFinancialAccount(shop.id);
                                  } else {
                                    setSelectedVisitorForLedger(shop.id);
                                  }
                                }}
                                className="w-8.5 h-8.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500 text-indigo-400 hover:text-slate-950 border border-indigo-500/30 hover:border-indigo-400 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-indigo-500/20 group/btn"
                                title="مشاهده حساب دفتری در تب حساب‌های دفتری"
                                aria-label="مشاهده حساب دفتری"
                              >
                                <BookOpen className="w-4.5 h-4.5 text-indigo-400 group-hover/btn:text-slate-950 transition-colors shrink-0" />
                              </button>
                              <div
                                role="tooltip"
                                className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-indigo-300 text-[11px] font-medium border border-indigo-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                              >
                                <span>حساب دفتری</span>
                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                              </div>
                            </div>
                          )}

                          {/* Verification Management Button */}
                          <div className="relative group/tooltip inline-flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => {
                                setVerifyingStoreModal(shop);
                                setVerificationTypeChoice(shop.verification_type || 'none');
                                setVerificationNoteInput(shop.verification_note || '');
                              }}
                              className={`w-8.5 h-8.5 rounded-xl transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 border shadow-xs group/btn ${
                                shop.verification_type === 'store'
                                  ? 'bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border-emerald-500/30 hover:border-emerald-400 hover:shadow-emerald-500/20'
                                  : shop.verification_type === 'bulk_consumer'
                                  ? 'bg-indigo-500/15 hover:bg-indigo-500 text-indigo-400 hover:text-slate-950 border-indigo-500/30 hover:border-indigo-400 hover:shadow-indigo-500/20'
                                  : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700/80 hover:border-slate-500'
                              }`}
                              title="تغییر یا ثبت احراز هویت مشتری"
                              aria-label="احراز هویت"
                            >
                              <ShieldCheck className="w-4.5 h-4.5 shrink-0" />
                            </button>
                            <div
                              role="tooltip"
                              className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-slate-200 text-[11px] font-medium border border-slate-700 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                            >
                              <span>احراز هویت</span>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                            </div>
                          </div>

                          {/* 1. Password Reset Button */}
                          <div className="relative group/tooltip inline-flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => {
                                setResettingPerson({
                                  id: shop.id,
                                  name: shop.name,
                                  type: 'supermarket',
                                  username: shop.username,
                                });
                                setResetPasswordError(null);
                              }}
                              className="w-8.5 h-8.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/30 hover:border-amber-400 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-amber-500/20 group/btn"
                              title="بازیابی و تغییر رمز عبور مشتری به 123456"
                              aria-label="بازیابی رمز عبور"
                            >
                              <KeyRound className="w-4.5 h-4.5 text-amber-400 group-hover/btn:text-slate-950 transition-colors shrink-0" />
                            </button>
                            <div
                              role="tooltip"
                              className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-amber-300 text-[11px] font-medium border border-amber-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                            >
                              <span>بازیابی رمز</span>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                            </div>
                          </div>

                          {/* 2. Fast Quick Toggle Button */}
                          <div className="relative group/tooltip inline-flex items-center justify-center">
                            <button
                              type="button"
                              disabled={isTogglingThis}
                              onClick={() => handleToggleApproval(shop)}
                              className={`w-8.5 h-8.5 rounded-xl transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 border ${
                                isApproved
                                  ? 'bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border-emerald-500/30 hover:border-emerald-400 shadow-xs hover:shadow-emerald-500/20'
                                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                              }`}
                              title={isApproved ? 'دسترسی فعال (کلیک جهت غیرفعال‌سازی)' : 'دسترسی غیرفعال (کلیک جهت فعال‌سازی)'}
                              aria-label={isApproved ? 'دسترسی فعال' : 'فعال‌سازی دسترسی'}
                            >
                              {isTogglingThis ? (
                                <Loader2 className="w-4.5 h-4.5 animate-spin shrink-0" />
                              ) : (
                                <Check className="w-4.5 h-4.5 stroke-[2.5] shrink-0" />
                              )}
                            </button>
                            <div
                              role="tooltip"
                              className={`pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-[11px] font-medium border shadow-2xl backdrop-blur-xs flex items-center gap-1 ${
                                isApproved
                                  ? 'text-emerald-300 border-emerald-500/40'
                                  : 'text-amber-300 border-amber-500/40'
                              }`}
                            >
                              <span>{isApproved ? 'دسترسی فعال' : 'فعال‌سازی دسترسی'}</span>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                            </div>
                          </div>

                          {/* 3. Edit Supermarket Button */}
                          <div className="relative group/tooltip inline-flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => handleOpenEditSupermarket(shop)}
                              className="w-8.5 h-8.5 rounded-xl bg-blue-600/15 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/30 hover:border-blue-500 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-blue-500/20"
                              title="ویرایش مشخصات مشتری"
                              aria-label="ویرایش"
                            >
                              <Edit2 className="w-4.5 h-4.5 shrink-0" />
                            </button>
                            <div
                              role="tooltip"
                              className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-blue-300 text-[11px] font-medium border border-blue-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                            >
                              <span>ویرایش</span>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                            </div>
                          </div>

                          {/* 4. Delete Supermarket Button */}
                          <div className="relative group/tooltip inline-flex items-center justify-center">
                            <button
                              type="button"
                              onClick={() => {
                                setDeletingSupermarket(shop);
                                setDeleteError(null);
                              }}
                              className="w-8.5 h-8.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 hover:border-rose-500 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0 shadow-xs hover:shadow-rose-500/20"
                              title="حذف مشتری"
                              aria-label="حذف"
                            >
                              <Trash2 className="w-4.5 h-4.5 shrink-0" />
                            </button>
                            <div
                              role="tooltip"
                              className="pointer-events-none absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 opacity-0 group-hover/tooltip:opacity-100 transition-all duration-150 transform group-hover/tooltip:-translate-y-0.5 z-40 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900/95 text-rose-300 text-[11px] font-medium border border-rose-500/40 shadow-2xl backdrop-blur-xs flex items-center gap-1"
                            >
                              <span>حذف</span>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900/95" />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Very bottom of the card: Expandable Triangular Note Button & Display Box */}
                      <div className="pt-1.5 border-t border-slate-900/80 flex flex-col items-center">
                        <button
                          type="button"
                          onClick={() => toggleStoreNote(shop.id)}
                          className={`w-7 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                            hasNote
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 hover:bg-amber-500/25 shadow-xs'
                              : 'bg-slate-900/60 border-slate-800/80 text-slate-500 hover:text-slate-300 hover:bg-slate-800/60'
                          }`}
                          title={hasNote ? 'مشاهده یادداشت اختصاصی مشتری' : 'یادداشت مشتری (خالی)'}
                          aria-label="یادداشت مشتری"
                        >
                          <span
                            className={`inline-block text-[9px] transition-transform duration-200 select-none ${
                              isNoteExpanded ? 'rotate-180' : ''
                            }`}
                          >
                            ▼
                          </span>
                        </button>

                        {/* Display Box (Purely for display, no edit or register buttons) */}
                        {isNoteExpanded && (
                          <div className="w-full mt-2 p-2.5 rounded-xl bg-slate-900/95 border border-slate-800 text-xs space-y-1.5 animate-in fade-in duration-150 shadow-inner">
                            <div className="text-[11px] font-bold text-slate-400 pb-1.5 border-b border-slate-800/80 flex items-center gap-1.5">
                              <StickyNote className={`w-3.5 h-3.5 ${hasNote ? 'text-amber-400' : 'text-slate-500'}`} />
                              <span>یادداشت اختصاصی مدیریت (محرمانه):</span>
                            </div>
                            {hasNote ? (
                              <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed font-normal bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/70 select-text">
                                {noteText}
                              </p>
                            ) : (
                              <p className="text-[11px] text-slate-500 italic py-1 text-center">
                                هیچ توضیحی برای این مشتری ثبت نشده است.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Supermarket Register Modal */}
      {isRegisterStoreModalOpen && (
        <React.Suspense fallback={<ModalSuspenseFallback />}>
          <SupermarketRegisterModal
            isOpen={isRegisterStoreModalOpen}
            onClose={() => setIsRegisterStoreModalOpen(false)}
          />
        </React.Suspense>
      )}

      {/* Excel Store Import Modal (Admin Only) */}
      {currentUser?.role === 'admin' && isExcelStoreImportOpen && (
        <React.Suspense fallback={<ModalSuspenseFallback />}>
          <ExcelStoreImportModal
            isOpen={isExcelStoreImportOpen}
            onClose={() => setIsExcelStoreImportOpen(false)}
            visitors={visitors}
          />
        </React.Suspense>
      )}

      {/* Add Staff Account Modal */}
      {isAddStaffOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center border border-blue-500/30">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">افزودن عضو جدید تیم</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    ایجاد حساب احراز هویت رسمی (ویزیتور یا انباردار)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isSubmittingStaff) {
                    setIsAddStaffOpen(false);
                    setStaffError(null);
                    setStaffSuccess(null);
                  }
                }}
                disabled={isSubmittingStaff}
                className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition disabled:opacity-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleStaffSubmit} className="p-5 space-y-4 overflow-y-auto">
              {staffSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{staffSuccess}</span>
                </div>
              )}

              {staffError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-xs text-rose-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{staffError}</span>
                </div>
              )}

              {/* Role selection */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  نقش سازمانی <span className="text-rose-400">*</span>
                </label>
                <select
                  dir="rtl"
                  value={staffForm.role}
                  onChange={(e) =>
                    setStaffForm((prev) => ({
                      ...prev,
                      role: e.target.value as 'admin' | 'warehouse' | 'visitor',
                    }))
                  }
                  disabled={isSubmittingStaff}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-3.5 pl-8 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 text-right appearance-none cursor-pointer"
                >
                  <option value="admin" className="bg-slate-900 text-slate-100 py-1.5 px-3">مدیر جدید سامانه (ادمین با دسترسی کامل)</option>
                  <option value="warehouse" className="bg-slate-900 text-slate-100 py-1.5 px-3">انباردار (مدیریت سردخانه و موجودی)</option>
                  <option value="visitor" className="bg-slate-900 text-slate-100 py-1.5 px-3">ویزیتور (پخش و بازاریابی مویرگی)</option>
                </select>
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    نام و نام خانوادگی <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder=""
                    disabled={isSubmittingStaff}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                    dir="rtl"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    شماره همراه <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="tel"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder=""
                    disabled={isSubmittingStaff}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 text-left font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Region (Only if role === 'visitor') */}
              {staffForm.role === 'visitor' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    منطقه تحت پوشش <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={staffForm.region}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, region: e.target.value }))}
                    placeholder=""
                    disabled={isSubmittingStaff}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                    dir="rtl"
                  />
                </div>
              )}

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  رمز عبور <span className="text-rose-400">*</span> (حداقل ۶ کاراکتر)
                </label>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
                  <input
                    type="password"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="••••••"
                    disabled={isSubmittingStaff}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 text-left font-mono"
                    dir="ltr"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  شماره موبایل واردشده به عنوان نام کاربری ورود شخص استفاده می‌شود.
                </p>
              </div>

              {/* Footer Buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddStaffOpen(false);
                    setStaffError(null);
                    setStaffSuccess(null);
                  }}
                  disabled={isSubmittingStaff}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStaff}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingStaff ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ثبت حساب...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>ثبت و ساخت حساب</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Supermarket Modal */}
      {editingSupermarket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center border border-blue-500/30">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">ویرایش مشخصات مشتری</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {editingSupermarket.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingSupermarket(null);
                  setEditSupermarketError(null);
                  setEditSupermarketSuccess(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-100 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleUpdateSupermarketSubmit} className="p-4 space-y-4 overflow-y-auto">
              {/* Error Message */}
              {editSupermarketError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2 text-rose-400 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{editSupermarketError}</span>
                </div>
              )}

              {/* Success Message */}
              {editSupermarketSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2 text-emerald-400 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{editSupermarketSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    نام فروشگاه / سوپرمارکت <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <Building className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder=""
                      disabled={isUpdatingSupermarket}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    نام مالک یا مدیر <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={editForm.owner}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, owner: e.target.value }))}
                      placeholder=""
                      disabled={isUpdatingSupermarket}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    شماره تماس / همراه <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={editForm.phone}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder=""
                      disabled={isUpdatingSupermarket}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono"
                      dir="ltr"
                    />
                  </div>
                  <p className="text-[11px] text-amber-400/90 mt-1">
                    شماره ورود با تغییر شماره تماس عوض نمی‌شود.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    پشتیبان / ویزیتور اختصاصی
                  </label>
                  <select
                    dir="rtl"
                    value={editForm.assigned_visitor_id}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, assigned_visitor_id: e.target.value }))}
                    disabled={isUpdatingSupermarket}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-3.5 pl-8 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 text-right appearance-none cursor-pointer"
                  >
                    <option value="direct" className="bg-slate-900 text-slate-100 py-1.5 px-3">
                      خرید مستقیم از {adminProfile?.business_title?.trim() || invoiceSettings?.brand_name?.trim() || 'دفتر پخش مرکزی'}
                    </option>
                    {visitors.map((v) => (
                      <option key={v.id} value={v.id} className="bg-slate-900 text-slate-100 py-1.5 px-3">
                        {v.name} ({v.region})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  شماره ورود به سامانه (ثابت)
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
                  <input
                    type="text"
                    value={editForm.username}
                    readOnly
                    disabled
                    className="w-full bg-slate-900/60 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-400 font-mono cursor-not-allowed opacity-80"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  آدرس دقیق <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
                  <textarea
                    value={editForm.address}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder=""
                    rows={2}
                    disabled={isUpdatingSupermarket}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>
              </div>

              {/* Map Location Section in Admin Edit */}
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs font-bold text-slate-300">موقعیت مکانی روی نقشه:</span>
                    {typeof editForm.latitude === 'number' && typeof editForm.longitude === 'number' ? (
                      <span className="text-[10px] text-emerald-400 font-medium">✓ ثبت شده</span>
                    ) : (
                      <span className="text-[10px] text-slate-500">ثبت نشده</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditLocationModalOpen(true)}
                      className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-bold transition cursor-pointer"
                    >
                      {typeof editForm.latitude === 'number' ? 'تغییر روی نقشه' : 'انتخاب روی نقشه'}
                    </button>
                    {typeof editForm.latitude === 'number' && (
                      <button
                        type="button"
                        onClick={() => setEditForm((prev) => ({ ...prev, latitude: null, longitude: null }))}
                        className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-bold transition cursor-pointer"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
                {typeof editForm.latitude === 'number' && typeof editForm.longitude === 'number' && (
                  <div className="pt-1.5 border-t border-slate-900 flex items-center justify-between text-[11px] text-slate-400">
                    <span>مختصات:</span>
                    <span className="font-mono text-slate-300 dir-ltr">
                      {editForm.latitude.toFixed(6)}, {editForm.longitude.toFixed(6)}
                    </span>
                  </div>
                )}
              </div>

              {/* Admin Private Note (توضیحات اختصاصی مدیریت - محرمانه) */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>توضیحات اختصاصی مدیریت (محرمانه)</span>
                  </label>
                  <span className="text-[10px] text-amber-400/90 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 font-bold">
                    فقط دید ادمین
                  </span>
                </div>
                <div className="relative">
                  <textarea
                    value={editForm.admin_note || ''}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, admin_note: e.target.value }))}
                    placeholder="نکات اختصاصی، یادداشت‌های پیگیری، هماهنگی‌ها یا توضیحات مدیریتی برای این مشتری..."
                    rows={3}
                    disabled={isUpdatingSupermarket}
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none leading-relaxed"
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  این توضیحات کاملاً محرمانه بوده و تنها در پنل ادمین نمایش داده می‌شود و مشتری یا ویزیتور به آن دسترسی ندارند.
                </p>
              </div>

              {/* Status Switch */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-200">وضعیت همکاری</span>
                  <p className="text-[11px] text-slate-400">فعال بودن حساب مشتری برای ثبت سفارشات</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditForm((prev) => ({ ...prev, is_active: !prev.is_active }))}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                    editForm.is_active
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  }`}
                >
                  {editForm.is_active ? 'فعال' : 'غیرفعال'}
                </button>
              </div>

              {/* Footer Buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSupermarket(null);
                    setEditSupermarketError(null);
                    setEditSupermarketSuccess(null);
                  }}
                  disabled={isUpdatingSupermarket}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingSupermarket}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-blue-600/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdatingSupermarket ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ذخیره...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>ذخیره تغییرات</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Location Picker Modal for Store Edit */}
      {isEditLocationModalOpen && (
        <React.Suspense fallback={<ModalSuspenseFallback />}>
          <LocationPickerModal
            isOpen={isEditLocationModalOpen}
            initial={
              typeof editForm.latitude === 'number' && typeof editForm.longitude === 'number'
                ? { lat: editForm.latitude, lng: editForm.longitude }
                : null
            }
            onConfirm={(lat, lng) => setEditForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
            onClose={() => setIsEditLocationModalOpen(false)}
          />
        </React.Suspense>
      )}

      {/* Delete Supermarket Confirmation Modal */}
      {deletingSupermarket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100">حذف مشتری / فروشگاه</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  آیا از حذف فروشگاه <strong className="text-white font-bold">{deletingSupermarket.name}</strong> با مدیریت آقای/خانم {deletingSupermarket.owner} اطمینان دارید؟
                </p>
                <p className="text-[11px] text-rose-400/90 pt-1">
                  این عملیات غیرقابل بازگشت است و حساب کاربری این مشتری حذف خواهد شد.
                </p>
              </div>
            </div>

            {/* Dependent stats breakdown */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-300">
                <span>تعداد سفارش‌های ثبت‌شده برای این فروشگاه:</span>
                <span className="font-bold font-mono text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-800/40">
                  {supermarketOrdersCount} سفارش
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                سوابق فاکتورهای پیشین در سیستم حفظ شده و شناسه فروشگاه به عنوان بایگانی نامشخص علامت‌گذاری می‌شود.
              </p>
            </div>

            {/* Warning if invoice/order previously issued */}
            {supermarketHasInvoices && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>هشدار: قبلاً برای این مشتری / فروشگاه فاکتور صادر شده است!</span>
                </div>
                <p className="text-[11px] text-amber-200/90 leading-relaxed pr-5">
                  اطلاعات و سوابق اقلام فاکتورهای پیشین در آرشیو ثبت می‌ماند، اما حساب کاربری مشتری به طور کامل حذف خواهد شد.
                </p>
              </div>
            )}

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeletingSupermarket(null);
                  setDeleteError(null);
                }}
                disabled={isDeletingSupermarket}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleDeleteSupermarketConfirm}
                disabled={isDeletingSupermarket}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-rose-600/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeletingSupermarket ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال حذف...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>تایید و حذف</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Supermarkets Confirmation Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100">
                  حذف گروهی {selectedStoreIds.length.toLocaleString('fa-IR')} فروشگاه / مشتری
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  آیا از حذف {selectedStoreIds.length.toLocaleString('fa-IR')} فروشگاه انتخاب‌شده اطمینان دارید؟
                </p>
                <p className="text-[11px] text-rose-400/90 pt-1">
                  این عملیات غیرقابل بازگشت است و حساب کاربری این مشتریان حذف خواهد شد. سوابق فاکتورهای پیشین در سیستم حفظ می‌شود.
                </p>
              </div>
            </div>

            {/* List preview of selected stores */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2 max-h-48 overflow-y-auto">
              <span className="text-[11px] font-bold text-slate-400 block mb-1">
                فروشگاه‌های انتخاب‌شده برای حذف:
              </span>
              <div className="space-y-1">
                {selectedStoreIds.map((id) => {
                  const store = supermarkets.find((s) => s.id === id);
                  if (!store) return null;
                  return (
                    <div key={id} className="flex items-center justify-between py-1 px-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-[11px]">
                      <span className="font-bold text-white">{store.name}</span>
                      <span className="text-slate-400">{store.owner} ({store.phone})</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Progress indicator during bulk deletion */}
            {isBulkDeleting && (
              <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-800/50 text-xs space-y-2">
                <div className="flex items-center justify-between text-blue-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                    <span>در حال حذف مشتریان...</span>
                  </span>
                  <span className="font-mono">
                    {bulkDeleteProgress.current.toLocaleString('fa-IR')} از {bulkDeleteProgress.total.toLocaleString('fa-IR')}
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-500 h-1.5 transition-all duration-200"
                    style={{
                      width: `${(bulkDeleteProgress.current / Math.max(1, bulkDeleteProgress.total)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer disabled:opacity-50"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isBulkDeleting}
                onClick={handleBulkDeleteStoresConfirm}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 disabled:opacity-50 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer"
              >
                {isBulkDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال حذف...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>بله، حذف قطعی {selectedStoreIds.length.toLocaleString('fa-IR')} فروشگاه</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Visitor Modal */}
      {editingVisitor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">ویرایش مشخصات ویزیتور</h3>
                  <p className="text-xs text-slate-400 mt-0.5">ویرایش اطلاعات «{editingVisitor.name}»</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingVisitor(null);
                  setEditVisitorError(null);
                  setEditVisitorSuccess(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editVisitorError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{editVisitorError}</span>
              </div>
            )}

            {editVisitorSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2 text-emerald-400 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{editVisitorSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveVisitorEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">نام و نام خانوادگی ویزیتور</label>
                <input
                  type="text"
                  value={visitorEditForm.name}
                  onChange={(e) => setVisitorEditForm({ ...visitorEditForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-hidden focus:border-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">شماره تماس</label>
                  <input
                    type="text"
                    value={visitorEditForm.phone}
                    onChange={(e) => setVisitorEditForm({ ...visitorEditForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-hidden focus:border-amber-500 font-mono"
                    required
                  />
                  <p className="text-[11px] text-amber-400/90 mt-1">
                    شماره ورود با تغییر شماره تماس عوض نمی‌شود.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">منطقه فعالیت</label>
                  <input
                    type="text"
                    value={visitorEditForm.region}
                    onChange={(e) => setVisitorEditForm({ ...visitorEditForm, region: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-hidden focus:border-amber-500"
                    placeholder="مثلاً: بابل و حومه"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">شماره ورود به سامانه (ثابت)</label>
                <input
                  type="text"
                  value={visitorEditForm.username}
                  readOnly
                  disabled
                  className="w-full px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs font-mono cursor-not-allowed opacity-80"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="visitor-active-toggle"
                  checked={visitorEditForm.is_active}
                  onChange={(e) => setVisitorEditForm({ ...visitorEditForm, is_active: e.target.checked })}
                  className="rounded border-slate-700 text-amber-500 focus:ring-amber-500 bg-slate-950"
                />
                <label htmlFor="visitor-active-toggle" className="text-xs text-slate-300 font-medium cursor-pointer">
                  حساب فعال است و اجازه ثبت سفارش دارد
                </label>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingVisitor(null);
                    setEditVisitorError(null);
                    setEditVisitorSuccess(null);
                  }}
                  disabled={isUpdatingVisitor}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingVisitor}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-amber-600/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdatingVisitor ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ذخیره...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>ذخیره تغییرات</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Visitor Confirmation Modal */}
      {deletingVisitor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100">حذف ویزیتور</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  آیا از حذف ویزیتور <strong className="text-white font-bold">{deletingVisitor.name}</strong> (منطقه {deletingVisitor.region}) اطمینان دارید؟
                </p>
                <p className="text-[11px] text-rose-400/90 pt-1">
                  توجه: با حذف ویزیتور، فروشگاه‌های تحت پوشش وی باقی می‌مانند و می‌توانید آن‌ها را به ویزیتور دیگری اختصاص دهید.
                </p>
              </div>
            </div>

            {/* Dependent stats breakdown */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-300">
                <span>فروشگاه‌های تحت پوشش این ویزیتور:</span>
                <span className="font-bold font-mono text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-800/40">
                  {visitorSupermarketsCount} فروشگاه
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>سفارش‌های ثبت‌شده با این ویزیتور:</span>
                <span className="font-bold font-mono text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded-md border border-blue-800/40">
                  {visitorOrdersCount} سفارش
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                پس از حذف، فروشگاه‌های تحت پوشش به حالت «خرید مستقیم از پخش مرکزی» درآمده و سوابق سفارشات حفظ می‌گردند.
              </p>
            </div>

            {/* Warning if invoice/order previously issued for this visitor */}
            {visitorHasInvoices && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>هشدار: قبلاً برای این شخص (ویزیتور) فاکتور صادر شده است!</span>
                </div>
                <p className="text-[11px] text-amber-200/90 leading-relaxed pr-5">
                  سوابق فاکتورهای پیشین حفظ شده و سفارش‌های در جریان به پخش مرکزی منتقل می‌گردند.
                </p>
              </div>
            )}

            {deleteVisitorError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deleteVisitorError}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeletingVisitor(null);
                  setDeleteVisitorError(null);
                }}
                disabled={isDeletingVisitor}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteVisitor}
                disabled={isDeletingVisitor}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white text-xs font-bold transition shadow-md shadow-rose-600/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeletingVisitor ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>در حال حذف...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>تایید و حذف ویزیتور</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Confirmation Modal */}
      {resettingPerson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-5 space-y-4 text-right">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-100">تولید رمز عبور موقت و بازنشانی</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  آیا از ایجاد رمز عبور موقت برای {resettingPerson.type === 'supermarket' ? 'فروشگاه / مشتری' : 'ویزیتور'}{' '}
                  <strong className="text-white font-bold">«{resettingPerson.name}»</strong> اطمینان دارید؟
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>• یک رمز موقت تصادفی و امن ۱۰ کاراکتری به صورت اختصاصی ساخته شده و یک‌بار به شما نمایش داده می‌شود.</p>
              <p className="text-amber-300/90 font-medium">• کاربر در اولین ورود موظف به تعریف یک رمز عبور جدید خواهد بود.</p>
              {resettingPerson.username && (
                <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>شماره کاربری جهت ورود:</span>
                  <span className="font-mono text-slate-200 font-semibold">{resettingPerson.username}</span>
                </div>
              )}
            </div>

            {resetPasswordError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetPasswordError}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setResettingPerson(null);
                  setResetPasswordError(null);
                }}
                disabled={isResettingPassword}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer disabled:opacity-50"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmResetPassword}
                disabled={isResettingPassword}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-slate-950 font-black text-xs transition shadow-md shadow-amber-600/30 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResettingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>در حال تولید رمز موقت...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 text-slate-950" />
                    <span>تولید رمز موقت و بازنشانی</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Temporary Password Display Modal (Shown once to admin) */}
      {temporaryPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in" dir="rtl">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-4 text-right">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                <KeyRound className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-100">رمز عبور موقت ایجاد شد</h3>
                <p className="text-xs text-amber-300 font-medium">
                  برای «{temporaryPasswordModal.personName}»
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <span className="text-xs text-slate-400 block font-medium">رمز عبور موقت جدید:</span>
              <div className="flex items-center justify-between gap-2 p-3 bg-slate-900 rounded-lg border border-slate-700">
                <span className="font-mono text-lg font-black text-amber-400 tracking-widest select-all">
                  {temporaryPasswordModal.temporaryPassword}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(temporaryPasswordModal.temporaryPassword);
                    setHasCopiedPassword(true);
                    setTimeout(() => setHasCopiedPassword(false), 2500);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold transition border border-amber-500/30 cursor-pointer"
                >
                  {hasCopiedPassword ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">کپی شد!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>کپی رمز</span>
                    </>
                  )}
                </button>
              </div>

              {temporaryPasswordModal.username && (
                <div className="text-xs text-slate-400 pt-1 border-t border-slate-800/80 flex items-center justify-between">
                  <span>نام کاربری / شماره ورود:</span>
                  <span className="font-mono text-slate-200 font-semibold">{temporaryPasswordModal.username}</span>
                </div>
              )}
            </div>

            <div className="p-3 bg-amber-950/40 rounded-xl border border-amber-800/50 space-y-1 text-xs text-amber-200/90 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5 text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>توجه امنیتی:</span>
              </p>
              <p>• این رمز موقت فقط همین یک‌بار نمایش داده می‌شود؛ لطفاً آن را کپی کرده و به کاربر تحویل دهید.</p>
              <p>• کاربر پس از ورود با این رمز، موظف به تغییر اجباری رمز عبور خواهد شد.</p>
            </div>

            <div className="pt-2 flex items-center justify-end border-t border-slate-800">
              <button
                type="button"
                onClick={() => setTemporaryPasswordModal(null)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                متوجه شدم و بستن
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Admin Change Self Password Modal */}
      {isAdminChangePasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">تغییر رمز عبور مدیر</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">احراز با رمز فعلی و ثبت رمز جدید</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAdminChangePasswordOpen(false);
                  setAdminChangePassError(null);
                  setAdminChangePassSuccess(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdminChangePasswordSubmit} className="space-y-3">
              {adminChangePassError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{adminChangePassError}</span>
                </div>
              )}

              {adminChangePassSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{adminChangePassSuccess}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">رمز عبور فعلی</label>
                <input
                  type="password"
                  value={adminCurrentPassword}
                  onChange={(e) => setAdminCurrentPassword(e.target.value)}
                  placeholder="رمز فعلی ورود"
                  disabled={isAdminChangingPass}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">رمز عبور جدید</label>
                <input
                  type="password"
                  value={adminNewPassword}
                  onChange={(e) => setAdminNewPassword(e.target.value)}
                  placeholder="حداقل ۶ کاراکتر"
                  disabled={isAdminChangingPass}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">تکرار رمز عبور جدید</label>
                <input
                  type="password"
                  value={adminConfirmPassword}
                  onChange={(e) => setAdminConfirmPassword(e.target.value)}
                  placeholder="تکرار رمز جدید"
                  disabled={isAdminChangingPass}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-500"
                  dir="ltr"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAdminChangePasswordOpen(false)}
                  disabled={isAdminChangingPass}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isAdminChangingPass}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isAdminChangingPass ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>در حال تغییر...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>ذخیره رمز جدید</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. Modal: Confirm Store Approval */}
      {approvingStoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">تایید حساب فروشگاه</h3>
                <p className="text-xs text-slate-400">احراز هویت و بررسی مشخصات فروشگاه</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
              آیا از تایید حساب کاربری فروشگاه <strong className="text-emerald-400">«{approvingStoreModal.name}»</strong> با مدیریت آقای/خانم <strong className="text-slate-100">{approvingStoreModal.owner}</strong> اطمینان دارید؟
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={() => setApprovingStoreModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={() => handleAdminSetStoreApproval(approvingStoreModal, 'approved')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-600/30 cursor-pointer disabled:opacity-50"
              >
                {isProcessingApproval ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>تایید حساب کاربری</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Modal: Reject Store Approval with optional reason */}
      {rejectingStoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">رد درخواست احراز فروشگاه</h3>
                <p className="text-xs text-slate-400">ثبت وضعیت رد احراز برای فروشگاه</p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              درخواست فروشگاه <strong className="text-rose-400">«{rejectingStoreModal.name}»</strong> رد خواهد شد.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">دلیل رد درخواست (اختیاری):</label>
              <textarea
                rows={3}
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="مثلاً: اطلاعات پروانه کسب ناقص است یا عدم احراز موقعیت مکانی..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-500 transition"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={() => setRejectingStoreModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isProcessingApproval}
                onClick={() => handleAdminSetStoreApproval(rejectingStoreModal, 'rejected', rejectNote)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-600/30 cursor-pointer disabled:opacity-50"
              >
                {isProcessingApproval ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                <span>ثبت رد درخواست</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Modal: Send SMS Notification after Approval */}
      {smsNotificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-blue-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">ارسال پیامک اطلاع‌رسانی</h3>
                  <p className="text-xs text-slate-400">به شماره {smsNotificationModal.phone}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSmsNotificationModal(null)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              حساب فروشگاه <strong className="text-emerald-400">«{smsNotificationModal.name}»</strong> تایید شد. جهت اطلاع به فروشگاه می‌توانید پیامک زیر را ارسال کنید:
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">متن پیامک ارسالی:</label>
              <textarea
                rows={3}
                value={smsNotificationModal.smsText}
                onChange={(e) =>
                  setSmsNotificationModal((prev) =>
                    prev ? { ...prev, smsText: e.target.value } : null
                  )
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 font-sans"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(smsNotificationModal.smsText);
                  setToastNotification({
                    type: 'success',
                    message: 'متن پیامک کپی شد.',
                  });
                  setTimeout(() => setToastNotification(null), 3000);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>کپی متن پیامک</span>
              </button>

              <a
                href={`sms:${smsNotificationModal.phone}?body=${encodeURIComponent(smsNotificationModal.smsText)}`}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-md shadow-blue-600/30 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>ارسال پیامک اطلاع‌رسانی</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 4. Modal: Visitor Financial Account Ledger */}
      {selectedVisitorForLedger && (
        <AccountLedgerModal
          isOpen={Boolean(selectedVisitorForLedger)}
          onClose={() => setSelectedVisitorForLedger(null)}
          profileId={selectedVisitorForLedger}
        />
      )}

      {/* 5. Modal: Quick Activate Financial Account */}
      {activatingVisitorId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setActivatingVisitorId(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">فعال‌سازی حساب دفتری ویزیتور</h3>
                <p className="text-xs text-slate-400">ایجاد تعهد و ثبت گردش‌های مالی</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              با فعال‌سازی حساب دفتری، امکان ثبت فاکتورهای معوق، دریافت و پرداخت‌های نقدی و چک برای این ویزیتور فعال خواهد شد.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300 font-medium">سقف اعتبار مجاز (تومان):</label>
              <input
                type="number"
                value={activatingCreditLimit}
                onChange={(e) => setActivatingCreditLimit(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="50000000"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActivatingVisitorId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isActivatingAccount}
                onClick={async () => {
                  if (!activatingVisitorId) return;
                  setIsActivatingAccount(true);
                  try {
                    const res = await activateFinancialAccount(activatingVisitorId, Number(activatingCreditLimit) || 0);
                    if (res.success) {
                      showToast(res.message, 'success');
                      setActivatingVisitorId(null);
                    } else {
                      showToast(res.message, 'error');
                    }
                  } finally {
                    setIsActivatingAccount(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-600/30 cursor-pointer disabled:opacity-50"
              >
                {isActivatingAccount ? 'در حال فعال‌سازی...' : 'تایید و فعال‌سازی'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Modal: Deactivate Account Confirm (Requirement 3: Preserves history) */}
      {deactivatingAccountModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setDeactivatingAccountModal(null)}
        >
          <div
            className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">غیرفعال‌سازی حساب دفتری</h3>
                <p className="text-xs text-slate-400">حساب «{deactivatingAccountModal.name}»</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              غیرفعال‌سازی حساب فقط وضعیت آن را تغییر می‌دهد و <strong>هیچ‌یک از سوابق مالی قبلی حذف نخواهد شد</strong>.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-medium">دلیل غیرفعال‌سازی (اختیاری):</label>
              <input
                type="text"
                value={deactivateAccountReason}
                onChange={(e) => setDeactivateAccountReason(e.target.value)}
                placeholder="دلیل..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeactivatingAccountModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isDeactivatingAccount}
                onClick={async () => {
                  if (!deactivatingAccountModal) return;
                  setIsDeactivatingAccount(true);
                  try {
                    const res = await deactivateFinancialAccount(
                      deactivatingAccountModal.id,
                      deactivateAccountReason
                    );
                    if (res.success) {
                      showToast(res.message, 'success');
                      setDeactivatingAccountModal(null);
                      setDeactivateAccountReason('');
                    } else {
                      showToast(res.message, 'error');
                    }
                  } finally {
                    setIsDeactivatingAccount(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-600/30 cursor-pointer disabled:opacity-50"
              >
                {isDeactivatingAccount ? 'در حال ثبت...' : 'تایید غیرفعال‌سازی'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Management Modal */}
      {verifyingStoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">مدیریت احراز هویت مشتری</h3>
                  <p className="text-xs text-slate-400">{verifyingStoreModal.name} ({verifyingStoreModal.owner})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVerifyingStoreModal(null)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="text-xs text-slate-300 font-semibold block">
                نوع احراز هویت:
              </label>
              
              <div className="grid grid-cols-1 gap-2">
                {/* 1. None */}
                <button
                  type="button"
                  onClick={() => setVerificationTypeChoice('none')}
                  className={`p-3 rounded-xl border text-right transition cursor-pointer flex items-center justify-between ${
                    verificationTypeChoice === 'none'
                      ? 'bg-slate-800 border-slate-600 text-slate-100 ring-2 ring-slate-500/30'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-slate-700/40 text-slate-400 flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-200">احراز نشده (none)</p>
                      <p className="text-[11px] text-slate-400">حساب در وضعیت عادی، بدون محدودیت در ثبت سفارش</p>
                    </div>
                  </div>
                  {verificationTypeChoice === 'none' && <Check className="w-4 h-4 text-slate-300" />}
                </button>

                {/* 2. Store */}
                <button
                  type="button"
                  onClick={() => setVerificationTypeChoice('store')}
                  className={`p-3 rounded-xl border text-right transition cursor-pointer flex items-center justify-between ${
                    verificationTypeChoice === 'store'
                      ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-100 ring-2 ring-emerald-500/30'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <BadgeCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-emerald-300">فروشگاه طرف قرارداد (store)</p>
                      <p className="text-[11px] text-slate-400">تایید شده به عنوان واحد صنفی سوپرمارکت و خرده‌فروشی</p>
                    </div>
                  </div>
                  {verificationTypeChoice === 'store' && <Check className="w-4 h-4 text-emerald-400" />}
                </button>

                {/* 3. Bulk Consumer */}
                <button
                  type="button"
                  onClick={() => setVerificationTypeChoice('bulk_consumer')}
                  className={`p-3 rounded-xl border text-right transition cursor-pointer flex items-center justify-between ${
                    verificationTypeChoice === 'bulk_consumer'
                      ? 'bg-indigo-950/40 border-indigo-500/60 text-indigo-100 ring-2 ring-indigo-500/30'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-indigo-300">مصرف‌کننده عمده (bulk_consumer)</p>
                      <p className="text-[11px] text-slate-400">سازمان‌ها، ارگان‌ها، رستوران‌ها و خریداران حجم بالا</p>
                    </div>
                  </div>
                  {verificationTypeChoice === 'bulk_consumer' && <Check className="w-4 h-4 text-indigo-400" />}
                </button>
              </div>

              {/* Note input */}
              <div className="space-y-1.5 pt-2">
                <label className="text-xs text-slate-400 font-medium">یادداشت احراز هویت (اختیاری):</label>
                <textarea
                  rows={2}
                  value={verificationNoteInput}
                  onChange={(e) => setVerificationNoteInput(e.target.value)}
                  placeholder="مثلاً: هماهنگی تلفنی انجام شد / جواز کسب تایید گردید..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                disabled={isProcessingVerification}
                onClick={() => setVerifyingStoreModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={isProcessingVerification}
                onClick={() =>
                  handleAdminSetStoreVerification(
                    verifyingStoreModal,
                    verificationTypeChoice,
                    verificationNoteInput
                  )
                }
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-lg shadow-blue-600/30 cursor-pointer disabled:opacity-50"
              >
                {isProcessingVerification ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>در حال ذخیره...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>ذخیره وضعیت احراز هویت</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

