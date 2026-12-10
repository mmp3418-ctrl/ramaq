import type { ReactNode } from 'react'
import { useStore } from '../context/StoreContext'
import { useLocale } from '../context/LocaleContext'
import { MaintenanceScreen } from './MaintenanceScreen'

export function StoreGate({ children }: { children: ReactNode }) {
  const { settings, loading } = useStore()
  const { t } = useLocale()

  if (loading) {
    return (
      <div className="store-loading" role="status">
        <p>{t('loading')}</p>
        <style>{`
          .store-loading {
            min-height: 100vh;
            display: grid;
            place-items: center;
            background: var(--color-surface);
            color: var(--color-text-muted);
            font-family: var(--font-ui);
            font-weight: 700;
          }
        `}</style>
      </div>
    )
  }

  if (settings.maintenance_mode) {
    return <MaintenanceScreen />
  }

  return <>{children}</>
}
