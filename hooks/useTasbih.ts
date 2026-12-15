import { useCallback, useMemo, useState } from 'react';

export interface TasbihState {
  label: string;
  target: number;
}

/** State tunggal untuk TasbihModal, menggantikan wiring berulang di tiap layar bacaan. */
export function useTasbih() {
  const [state, setState] = useState<TasbihState | null>(null);

  const openTasbih = useCallback((label: string, target: number) => {
    setState({ label, target });
  }, []);

  const closeTasbih = useCallback(() => {
    setState(null);
  }, []);

  const modalProps = useMemo(
    () => ({
      visible: Boolean(state),
      label: state?.label ?? '',
      target: state?.target ?? 100,
      onClose: closeTasbih,
    }),
    [state, closeTasbih]
  );

  return { state, openTasbih, closeTasbih, modalProps };
}
