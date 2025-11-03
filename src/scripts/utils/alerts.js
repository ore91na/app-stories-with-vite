import Swal from 'sweetalert2';

export function alertSuccess(title = 'Sukses', text = '') {
  return Swal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonText: 'OK',
  });
}

export function alertError(title = 'Terjadi Kesalahan', text = '') {
  return Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonText: 'OK',
  });
}

export function alertInfo(title = 'Informasi', text = '') {
  return Swal.fire({
    icon: 'info',
    title,
    text,
    confirmButtonText: 'OK',
  });
}

export async function confirmDialog({
  title = 'Apakah Anda yakin?',
  text = '',
  confirmButtonText = 'Ya',
  cancelButtonText = 'Batal',
  icon = 'question',
} = {}) {
  const res = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    focusCancel: true,
  });
  return res.isConfirmed;
}
