export type IconName =
  | 'check'
  | 'chevron-down'
  | 'chevron-right'
  | 'close'
  | 'edit'
  | 'search'
  | 'spinner'
  | 'caret-down'
  | 'caret-up'

export interface IconProps {
  name: IconName
  className?: string
}

export function Icon(props: IconProps) {
  const strokeIcon = () =>
    props.name === 'check' ||
    props.name === 'close' ||
    props.name === 'edit' ||
    props.name === 'search'
  const viewBox = () => (props.name === 'spinner' ? '0 0 24 24' : '0 0 20 20')

  return (
    <svg
      className={props.className ?? 'size-4'}
      viewBox={viewBox()}
      fill={strokeIcon() || props.name === 'spinner' ? 'none' : 'currentColor'}
      stroke={strokeIcon() || props.name === 'spinner' ? 'currentColor' : undefined}
      strokeWidth={props.name === 'check' ? '2.5' : props.name === 'search' ? '1.7' : '2'}
      aria-hidden="true"
    >
      {props.name === 'check' && (
        <>
          <path d="m4 10 4 4 8-8" />
        </>
      )}
      {props.name === 'chevron-down' && (
        <>
          <path d="M5 7l5 6 5-6H5z" />
        </>
      )}
      {props.name === 'chevron-right' && (
        <>
          <path d="M7 5l6 5-6 5V5z" />
        </>
      )}
      {props.name === 'close' && (
        <>
          <path d="m5 5 10 10M15 5 5 15" />
        </>
      )}
      {props.name === 'edit' && (
        <>
          <path d="m13.5 4.5 2 2M4 16l3.5-.8 8.7-8.7a1.4 1.4 0 0 0-2-2l-8.7 8.7L4 16Z" />
        </>
      )}
      {props.name === 'search' && (
        <>
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m13 13 4 4" />
        </>
      )}
      {props.name === 'spinner' && (
        <>
          <circle cx="12" cy="12" r="9" strokeOpacity=".25" strokeWidth="3" />
          <path d="M21 12a9 9 0 0 0-9-9" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {props.name === 'caret-down' && (
        <>
          <path d="M10 14l-5-6h10l-5 6z" />
        </>
      )}
      {props.name === 'caret-up' && (
        <>
          <path d="M10 6l5 6H5l5-6z" />
        </>
      )}
    </svg>
  )
}
