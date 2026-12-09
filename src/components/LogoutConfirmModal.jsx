import { LogOut } from 'lucide-react';
import ConfirmModal from './ConfirmModal';

/**
 * Modal konfirmasi sebelum mengakhiri sesi autentikasi Firebase.
 */
function LogoutConfirmModal({
  isOpen,
  isLoggingOut = false,
  accountLabel = 'Pengurus Advokastra',
  onCancel,
  onConfirm,
}) {
  return (
    <ConfirmModal
      isOpen={isOpen}
      isPending={isLoggingOut}
      icon={LogOut}
      title="Keluar dari ruang kerja?"
      description={(
        <>
          Sesi aktif untuk{' '}
          <span className="font-medium text-slate-800">{accountLabel}</span> akan
          diakhiri dan Anda akan kembali ke halaman beranda.
        </>
      )}
      closeLabel="Tutup konfirmasi keluar"
      confirmLabel="Ya, Keluar"
      pendingLabel="Mengakhiri sesi..."
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

export default LogoutConfirmModal;
