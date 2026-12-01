"use client";
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { errorText } from '@/lib/offers-manager/workspace-store';
export function ConfirmButton({label, question, onConfirm, disabled = false}: {label: string; question: string; onConfirm: () => unknown | Promise<unknown>; disabled?: boolean}) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <AlertDialog open={open} onOpenChange={v => {if (!busy) {setOpen(v); setError('');}}}><AlertDialogTrigger asChild><Button type="button" variant="outline" disabled={disabled}>{label}</Button></AlertDialogTrigger>
    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{question}</AlertDialogTitle><AlertDialogDescription>La acción se aplicará sólo a la oferta seleccionada.</AlertDialogDescription></AlertDialogHeader>
      {error && <p role="alert">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={async e => {e.preventDefault(); if (busy) return; setBusy(true); try {await onConfirm(); setOpen(false);} catch (err) {setError(errorText(err));} finally {setBusy(false);}}}>{busy ? 'Procesando…' : 'Confirmar'}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
  </AlertDialog>;
}
