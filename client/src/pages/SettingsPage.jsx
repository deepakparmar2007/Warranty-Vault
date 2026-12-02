import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Save,
  Trash2,
  UserRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
} from '../components/ui/index.js';
import { useAuth } from '../context/useAuth.js';
import api from '../services/api.js';
import { getProducts } from '../services/productService.js';

const thresholdChoices = [15, 30, 45, 60];

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

async function fetchAllProducts() {
  const products = [];
  let page = 1;
  let pageCount = 1;

  while (page <= pageCount) {
    const result = await getProducts({ page, limit: 100 });
    if (
      !Array.isArray(result.products) ||
      !Number.isSafeInteger(result.pagination?.pages) ||
      result.pagination.pages < 0
    ) {
      throw new Error('The product list response was incomplete.');
    }

    products.push(...result.products);
    pageCount = result.pagination.pages;
    page += 1;
  }

  return products;
}

function SettingsPage() {
  const { logout, refreshUser, user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [threshold, setThreshold] = useState(String(user?.expiringSoonThresholdDays || 30));
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const closeDeleteModal = useCallback(() => {
    if (!isDeletingAccount) {
      setIsDeleteModalOpen(false);
      setDeletePassword('');
    }
  }, [isDeletingAccount]);

  async function handleProfileSave(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    const thresholdDays = Number(threshold);
    if (!trimmedName || trimmedName.length > 80) {
      toast.error('Enter a name between 1 and 80 characters.');
      return;
    }
    if (!Number.isInteger(thresholdDays) || thresholdDays < 1 || thresholdDays > 180) {
      toast.error('Choose a valid warranty warning threshold.');
      return;
    }

    setIsSavingProfile(true);
    try {
      await api.put('/auth/profile', {
        name: trimmedName,
        expiringSoonThresholdDays: thresholdDays,
      });
      await refreshUser();
      setName(trimmedName);
      setThreshold(String(thresholdDays));
      toast.success('Profile and warranty preferences saved.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Profile settings could not be saved.'));
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleCsvDownload() {
    setIsDownloadingCsv(true);
    try {
      const { data } = await api.get('/products/export/csv', { responseType: 'blob' });
      saveBlob(
        data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8' }),
        'warranty-vault-export.csv',
      );
      toast.success('CSV spreadsheet downloaded.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'CSV export could not be downloaded.'));
    } finally {
      setIsDownloadingCsv(false);
    }
  }

  async function handlePdfDownload() {
    setIsDownloadingPdf(true);
    try {
      const products = await fetchAllProducts();
      const { generateFullPortfolioPDF } = await import('../utils/claimPdfGenerator.js');
      generateFullPortfolioPDF({ user, products });
      toast.success('Full warranty report downloaded.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'The full warranty report could not be generated.'));
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    if (!currentPassword) {
      toast.error('Enter your current password.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      toast.error('New password must be at least 8 characters and contain a letter and a number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(data.message || 'Password updated successfully.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Password could not be changed.'));
    } finally {
      setIsChangingPassword(false);
    }
  }

  async function handleAccountDeletion(event) {
    event.preventDefault();
    if (!deletePassword) {
      toast.error('Enter your password to confirm account deletion.');
      return;
    }

    setIsDeletingAccount(true);
    try {
      const { data } = await api.delete('/auth/account', {
        data: { password: deletePassword },
      });
      toast.success(data.message || 'Account and associated data permanently deleted.');
      try {
        await logout();
      } catch {
        toast.error('Account was deleted. The local session was cleared, but server sign-out could not be confirmed.');
      } finally {
        navigate('/', { replace: true });
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Account could not be deleted.'));
      setIsDeletingAccount(false);
    }
  }

  const thresholdOptions = [...thresholdChoices];
  const currentThreshold = Number(threshold);
  if (!thresholdChoices.includes(currentThreshold)) {
    thresholdOptions.push(currentThreshold);
    thresholdOptions.sort((left, right) => left - right);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header>
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Account controls</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Settings
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Manage your profile, warranty alerts, data exports, and account security.
        </p>
      </header>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <UserRound aria-hidden="true" className="size-5" />
            </span>
            <div>
              <CardTitle>Profile &amp; Warranty Preferences</CardTitle>
              <CardDescription>Update your account name and when products are flagged as expiring soon.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleProfileSave}>
            <Input
              label="Full Name"
              name="name"
              autoComplete="name"
              maxLength={80}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <Select
              label="Expiring Soon Warning"
              name="expiringSoonThresholdDays"
              options={thresholdOptions.map((days) => ({
                value: String(days),
                label: thresholdChoices.includes(days) ? `${days} days before expiry` : `${days} days (current setting)`,
              }))}
              placeholder=""
              value={threshold}
              onChange={(event) => setThreshold(event.target.value)}
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                isLoading={isSavingProfile}
                leftIcon={<Save aria-hidden="true" className="size-4" />}
              >
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
              <Download aria-hidden="true" className="size-5" />
            </span>
            <div>
              <CardTitle>Data Export &amp; Backup</CardTitle>
              <CardDescription>Keep a spreadsheet or printable report of your saved warranty records.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              className="min-h-12 justify-start"
              isLoading={isDownloadingCsv}
              leftIcon={<FileSpreadsheet aria-hidden="true" className="size-4" />}
              onClick={handleCsvDownload}
            >
              Download CSV Spreadsheet
            </Button>
            <Button
              variant="outline"
              className="min-h-12 justify-start"
              isLoading={isDownloadingPdf}
              leftIcon={<FileText aria-hidden="true" className="size-4" />}
              onClick={handlePdfDownload}
            >
              Download Full Warranty Report (PDF)
            </Button>
          </div>
          <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Exports include only products belonging to your account. The report marks active and expiring warranties as protected value.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
              <KeyRound aria-hidden="true" className="size-5" />
            </span>
            <div>
              <CardTitle>Security &amp; Password</CardTitle>
              <CardDescription>Choose a strong password that is at least 8 characters long and contains a letter and a number.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handlePasswordChange}>
            <Input
              label="Current Password"
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="New Password"
                type="password"
                name="newPassword"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <Input
                label="Confirm New Password"
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                isLoading={isChangingPassword}
                leftIcon={<KeyRound aria-hidden="true" className="size-4" />}
              >
                Update Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-rose-300 dark:border-rose-900">
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
              <AlertTriangle aria-hidden="true" className="size-5" />
            </span>
            <div>
              <CardTitle className="text-rose-700 dark:text-rose-300">Danger Zone</CardTitle>
              <CardDescription>
                Permanently delete your account, products, receipts, reminders, and associated account records. This action cannot be undone.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 border-t border-rose-100 pt-4 dark:border-rose-950 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Export your data before deleting your account if you may need it later.
          </p>
          <Button
            variant="danger"
            leftIcon={<Trash2 aria-hidden="true" className="size-4" />}
            onClick={() => setIsDeleteModalOpen(true)}
          >
            Delete Account
          </Button>
        </CardContent>
      </Card>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title="Permanently delete your account?"
        description="This permanently removes your account, products, receipts, reminders, and associated records. Enter your password to confirm."
      >
        <form className="space-y-5" onSubmit={handleAccountDeletion}>
          <Input
            label="Account Password"
            type="password"
            name="deletePassword"
            autoComplete="current-password"
            required
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
          />
          <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <Button variant="outline" disabled={isDeletingAccount} onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              isLoading={isDeletingAccount}
              leftIcon={<Trash2 aria-hidden="true" className="size-4" />}
            >
              Permanently Delete Account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default SettingsPage;
