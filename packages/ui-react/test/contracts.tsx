import {
  Select,
  SearchSelect,
  MultiSelect,
  TreeSelect,
  AsyncSearchSelect,
  InputNumber,
  Checkbox,
} from '../src'
const devices = [{ label: 'Sensor', value: 0, serial: 'S1' }]
export function Controls({ setDevice }: { setDevice: (id: number | null) => void }) {
  return (
    <>
      <Select
        options={devices}
        onChange={setDevice}
        onSelect={device => device.serial.toLowerCase()}
      />
      <SearchSelect
        options={devices}
        renderValue={option => <strong>{option.serial}</strong>}
        onChange={setDevice}
      />
      <AsyncSearchSelect
        loadOptions={async () => devices}
        onChange={setDevice}
        renderOption={option => option.serial}
      />
      <MultiSelect options={devices} onChange={values => values.map(v => v.toFixed())} />
      <TreeSelect options={devices} onChange={setDevice} />
      <InputNumber onChange={setDevice} />
      <Checkbox label="Enabled" onChange={checked => checked.valueOf()} />
      {/* @ts-expect-error Option keys must match the value type. */}
      <Select options={devices} value="0" />
    </>
  )
}
