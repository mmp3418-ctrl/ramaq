import { useLocalizedText } from '../../hooks/useLocalizedText'

interface Props {
  ar?: string | null
  en?: string | null
  fallback?: string
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div'
  className?: string
}

/** Renders dynamic admin text with AR exact / EN auto-translate. */
export function LocalizedText({ ar, en, fallback = '', as = 'span', className }: Props) {
  const text = useLocalizedText(ar, en, fallback)
  const Tag = as
  return <Tag className={className}>{text}</Tag>
}
