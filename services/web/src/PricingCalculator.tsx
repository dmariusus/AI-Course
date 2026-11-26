import { useId, useMemo, useState } from 'react'
import type { LessonGuide, PricingCalculatorInputs, PricingModel } from '../../api/src/course/lessonGuides'

type CalculatorConfig = NonNullable<LessonGuide['calculator']>
type NumericField = Exclude<keyof PricingCalculatorInputs, 'pricingModel'>
type FieldValues = Record<NumericField, string>

const pricingModels: { value: PricingModel; label: string; priceLabel: string; unit: string }[] = [
  { value: 'internal', label: 'Internal use (no price; measure ROI)', priceLabel: 'Price', unit: '' },
  { value: 'per-task', label: 'Per task or conversation', priceLabel: 'Price per task ($)', unit: 'task' },
  { value: 'per-outcome', label: 'Per successful outcome', priceLabel: 'Price per outcome ($)', unit: 'outcome' },
  { value: 'per-seat', label: 'Per seat per month', priceLabel: 'Price per seat ($)', unit: 'seat' },
  { value: 'flat', label: 'Flat monthly fee', priceLabel: 'Monthly fee ($)', unit: 'month' },
]

const fields: { key: NumericField; label: string; step: string; max?: number; hint: string }[] = [
  { key: 'tasksPerMonth', label: 'Tasks per month', step: '1', hint: 'Conversations, cases, or documents.' },
  { key: 'successRate', label: 'Success rate (%)', step: '1', max: 100, hint: 'Share resolved without a person.' },
  { key: 'actionsPerTask', label: 'AI actions per task', step: '0.1', hint: 'Model calls, tool calls, or agent actions.' },
  { key: 'costPerAction', label: 'Cost per action ($)', step: '0.01', hint: 'From a rate card, such as credits.' },
  { key: 'otherCostPerTask', label: 'Other cost per task ($)', step: '0.01', hint: 'Review, data, payment, or store fees.' },
  { key: 'fixedMonthlyCost', label: 'Fixed monthly cost ($)', step: '1', hint: 'Licenses, hosting, maintenance.' },
  { key: 'valuePerSuccess', label: 'Value per success ($)', step: '0.01', hint: 'What one success is worth to the customer.' },
]

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const preciseMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 })

function toFields(inputs: PricingCalculatorInputs): FieldValues {
  return {
    tasksPerMonth: String(inputs.tasksPerMonth),
    successRate: String(inputs.successRate),
    actionsPerTask: String(inputs.actionsPerTask),
    costPerAction: String(inputs.costPerAction),
    otherCostPerTask: String(inputs.otherCostPerTask),
    fixedMonthlyCost: String(inputs.fixedMonthlyCost),
    price: String(inputs.price),
    seats: String(inputs.seats),
    valuePerSuccess: String(inputs.valuePerSuccess),
  }
}

function readNumber(value: string, max = Number.POSITIVE_INFINITY) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), max) : 0
}

function calculateUnitEconomics(inputs: PricingCalculatorInputs) {
  const successes = inputs.tasksPerMonth * (inputs.successRate / 100)
  const totalCost = inputs.tasksPerMonth * (inputs.actionsPerTask * inputs.costPerAction + inputs.otherCostPerTask) + inputs.fixedMonthlyCost
  const billableUnits = {
    internal: 0,
    'per-task': inputs.tasksPerMonth,
    'per-outcome': successes,
    'per-seat': inputs.seats,
    flat: 1,
  }[inputs.pricingModel]
  const revenue = inputs.pricingModel === 'internal' ? 0 : billableUnits * inputs.price
  const valueCreated = successes * inputs.valuePerSuccess
  const customerPays = inputs.pricingModel === 'internal' ? totalCost : revenue
  return {
    successes,
    totalCost,
    revenue,
    valueCreated,
    costPerTask: inputs.tasksPerMonth > 0 ? totalCost / inputs.tasksPerMonth : null,
    costPerSuccess: successes > 0 ? totalCost / successes : null,
    grossProfit: revenue - totalCost,
    grossMargin: revenue > 0 ? (revenue - totalCost) / revenue : null,
    breakEvenPrice: billableUnits > 0 ? totalCost / billableUnits : null,
    customerNetValue: valueCreated - customerPays,
    roi: inputs.pricingModel === 'internal' && totalCost > 0 ? (valueCreated - totalCost) / totalCost : null,
    valueCaptured: valueCreated > 0 && revenue > 0 ? revenue / valueCreated : null,
  }
}

function formatOptional(value: number | null, formatter: Intl.NumberFormat) {
  return value === null ? '—' : formatter.format(value)
}

export function PricingCalculator({ title, intro, presets }: CalculatorConfig) {
  const baseId = useId()
  const [presetId, setPresetId] = useState(presets[0]?.id ?? 'custom')
  const [model, setModel] = useState<PricingModel>(presets[0]?.inputs.pricingModel ?? 'per-task')
  const [values, setValues] = useState<FieldValues>(() => toFields(presets[0]?.inputs ?? {
    tasksPerMonth: 1000, successRate: 70, actionsPerTask: 3, costPerAction: 0.1, otherCostPerTask: 0,
    fixedMonthlyCost: 0, pricingModel: 'per-task', price: 1, seats: 0, valuePerSuccess: 3,
  }))
  const activePreset = presets.find((preset) => preset.id === presetId)
  const modelInfo = pricingModels.find((option) => option.value === model) ?? pricingModels[0]

  const inputs = useMemo<PricingCalculatorInputs>(() => ({
    tasksPerMonth: readNumber(values.tasksPerMonth),
    successRate: readNumber(values.successRate, 100),
    actionsPerTask: readNumber(values.actionsPerTask),
    costPerAction: readNumber(values.costPerAction),
    otherCostPerTask: readNumber(values.otherCostPerTask),
    fixedMonthlyCost: readNumber(values.fixedMonthlyCost),
    pricingModel: model,
    price: readNumber(values.price),
    seats: readNumber(values.seats),
    valuePerSuccess: readNumber(values.valuePerSuccess),
  }), [model, values])
  const result = calculateUnitEconomics(inputs)
  const internal = model === 'internal'

  const choosePreset = (id: string) => {
    const preset = presets.find((item) => item.id === id)
    setPresetId(id)
    if (!preset) return
    setModel(preset.inputs.pricingModel)
    setValues(toFields(preset.inputs))
  }
  const updateField = (key: NumericField, value: string) => {
    setPresetId('custom')
    setValues((current) => ({ ...current, [key]: value }))
  }

  let verdict: { tone: 'good' | 'warn' | 'bad'; text: string }
  if (internal) {
    verdict = result.customerNetValue >= 0
      ? { tone: 'good', text: `Value created exceeds the AI cost by ${money.format(result.customerNetValue)} a month. Confirm the success rate and value per success with a pilot.` }
      : { tone: 'bad', text: `The AI costs ${money.format(-result.customerNetValue)} a month more than the value it creates. Reduce actions, raise the success rate, or choose another use case.` }
  } else if (result.grossProfit < 0) {
    verdict = { tone: 'bad', text: `You lose ${money.format(-result.grossProfit)} a month. Raise the price above ${formatOptional(result.breakEvenPrice, preciseMoney)} per ${modelInfo.unit}, cap usage, or lower the cost per task.` }
  } else if (result.customerNetValue < 0) {
    verdict = { tone: 'warn', text: 'You are profitable, but the customer pays more than the value they receive. Expect churn unless the value estimate is too low.' }
  } else {
    verdict = { tone: 'good', text: `You keep a ${formatOptional(result.grossMargin, percent)} gross margin and the customer keeps ${money.format(result.customerNetValue)} of value each month.` }
  }

  const outputs = internal
    ? [
        ['Monthly AI cost', money.format(result.totalCost)],
        ['Cost per task', formatOptional(result.costPerTask, preciseMoney)],
        ['Cost per success', formatOptional(result.costPerSuccess, preciseMoney)],
        ['Value created', money.format(result.valueCreated)],
        ['Net monthly value', money.format(result.customerNetValue)],
        ['Return on cost', formatOptional(result.roi, percent)],
      ]
    : [
        ['Monthly revenue', money.format(result.revenue)],
        ['Cost to serve', money.format(result.totalCost)],
        ['Gross margin', `${money.format(result.grossProfit)} (${formatOptional(result.grossMargin, percent)})`],
        [`Break-even price per ${modelInfo.unit}`, formatOptional(result.breakEvenPrice, preciseMoney)],
        ['Customer net value', money.format(result.customerNetValue)],
        ['Share of value you charge', formatOptional(result.valueCaptured, percent)],
      ]

  return (
    <section className="pricing-calculator lesson-section" id="pricing-calculator" aria-labelledby={`${baseId}-heading`}>
      <span className="section-kicker">Interactive calculator</span>
      <h2 id={`${baseId}-heading`}>{title}</h2>
      <p>{intro}</p>

      <div className="calculator-controls">
        <label htmlFor={`${baseId}-preset`}>
          <span>Scenario</span>
          <select id={`${baseId}-preset`} value={presetId} onChange={(event) => choosePreset(event.target.value)}>
            {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
            <option value="custom">Custom numbers</option>
          </select>
        </label>
        <label htmlFor={`${baseId}-model`}>
          <span>Pricing model</span>
          <select
            id={`${baseId}-model`}
            value={model}
            onChange={(event) => { setPresetId('custom'); setModel(event.target.value as PricingModel) }}
          >
            {pricingModels.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      {activePreset && <p className="calculator-note">{activePreset.note}</p>}

      <div className="calculator-grid">
        <fieldset className="calculator-inputs">
          <legend>Assumptions</legend>
          {fields.map((field) => (
            <label key={field.key} htmlFor={`${baseId}-${field.key}`}>
              <span>{field.label}</span>
              <input
                id={`${baseId}-${field.key}`}
                type="number"
                inputMode="decimal"
                min="0"
                max={field.max}
                step={field.step}
                value={values[field.key]}
                onChange={(event) => updateField(field.key, event.target.value)}
              />
              <small>{field.hint}</small>
            </label>
          ))}
          {!internal && (
            <label htmlFor={`${baseId}-price`}>
              <span>{modelInfo.priceLabel}</span>
              <input id={`${baseId}-price`} type="number" inputMode="decimal" min="0" step="0.01" value={values.price} onChange={(event) => updateField('price', event.target.value)} />
              <small>What you charge.</small>
            </label>
          )}
          {model === 'per-seat' && (
            <label htmlFor={`${baseId}-seats`}>
              <span>Seats</span>
              <input id={`${baseId}-seats`} type="number" inputMode="numeric" min="0" step="1" value={values.seats} onChange={(event) => updateField('seats', event.target.value)} />
              <small>Paying users.</small>
            </label>
          )}
        </fieldset>

        <div className="calculator-results" aria-live="polite">
          <h3>Monthly results</h3>
          <dl>
            {outputs.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <p className={`calculator-verdict ${verdict.tone}`}>{verdict.text}</p>
        </div>
      </div>
      <p className="privacy-caption">Estimates only. Numbers stay in your browser and are not saved. Verify current vendor pricing before making decisions.</p>
    </section>
  )
}
