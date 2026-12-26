import './editor-input.scss'

type EditorInputProps = {
    value: string
    onChange: (value: string) => void
}

export default function EditorInput({ onChange, value }: EditorInputProps) {
    return (
        <div className='customEditor'>
            <textarea
                className='rsw-editor'
                aria-label='Комментарий к заказу'
                placeholder='Комментарий к заказу'
                rows={4}
                maxLength={5000}
                value={value || ''}
                onChange={(event) => onChange(event.target.value)}
                style={{ resize: 'vertical' }}
            />
        </div>
    )
}