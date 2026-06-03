<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">Record Remittance</h1>
      <p class="page-subtitle">Paste an M-Pesa message to record operator payment</p>
    </div>

    <div class="page-content">
      <div class="grid-2" style="align-items:start;">
      <!-- Entry form -->
      <div class="card">
        <div class="card-title">New Payment Entry</div>

        <div class="form-group">
          <label class="form-label">Rickshaw Plate Number</label>
          <select v-model="form.plate" class="form-control" @change="onPlateChange">
            <option value="">— Select plate —</option>
            <option v-for="rk in store.rickshaws" :key="rk.id" :value="rk.plate_number">
              {{ rk.plate_number }} · {{ rk.operator_name }}
            </option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">M-Pesa Confirmation Message</label>
          <textarea
            v-model="form.mpesaRaw"
            class="form-control"
            placeholder="Paste full M-Pesa SMS here e.g.&#10;SHJ1234ABC Confirmed. You have received Ksh700 from JOHN KAMAU 0712345678 on 20/5/26 at 8:00 AM"
            @input="parseSms"
          ></textarea>
        </div>

        <!-- Parse preview -->
        <div v-if="parsed.code || parsed.amount" class="parse-preview" style="margin-bottom:16px;">
          <div class="parse-row">
            <span class="parse-key">Transaction Code</span>
            <span class="parse-val" :class="parsed.code ? 'ok' : 'warn'">
              {{ parsed.code || '⚠ Not found' }}
            </span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Amount Paid</span>
            <span class="parse-val" :class="parsed.amount ? 'ok' : 'warn'">
              {{ parsed.amount ? kes(parsed.amount) : '⚠ Not found' }}
            </span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Payment Date</span>
            <span class="parse-val" :class="parsed.date ? 'ok' : 'warn'">
              {{ parsed.date ? fmtDate(parsed.date) : '⚠ Not found' }}
            </span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Day Type</span>
            <span class="parse-val badge" :class="dayTypeBadge">{{ parsed.dayType }}</span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Expected Remit</span>
            <span class="parse-val">{{ kes(parsed.expectedRemit) }}</span>
          </div>
          <div class="parse-row">
            <span class="parse-key">Deficit / Surplus</span>
            <span class="parse-val" :class="parsed.deficit > 0 ? 'warn' : 'ok'">
              <template v-if="parsed.deficit > 0">⬇ Deficit {{ kes(parsed.deficit) }}</template>
              <template v-else-if="parsed.surplus > 0">⬆ Surplus {{ kes(parsed.surplus) }}</template>
              <template v-else>✓ Full payment</template>
            </span>
          </div>
        </div>

        <!-- Override date (if parser fails) -->
        <div v-if="parsed.amount && !parsed.date" class="form-group">
          <label class="form-label">Payment Date (enter manually)</label>
          <input type="date" v-model="form.manualDate" class="form-control" />
        </div>

        <div v-if="alert.msg" :class="['alert', 'alert-' + alert.type]">{{ alert.msg }}</div>

        <button
          class="btn btn-primary"
          :disabled="!canSave || saving"
          @click="saveRecord"
          style="width:100%"
        >
          {{ saving ? 'Saving…' : '💾 Save Remittance' }}
        </button>
      </div>

      <!-- Recent remittances for selected plate -->
      <div>
        <div class="card">
          <div class="card-title">
            {{ form.plate ? form.plate + ' — Recent Payments' : 'Select a plate to see history' }}
          </div>

          <div v-if="!form.plate" class="alert alert-info">Select a plate number above.</div>

          <div v-else-if="plateHistory.length === 0" style="color:var(--text2);font-size:14px;">
            No payments recorded for this vehicle yet.
          </div>

          <div v-else class="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Paid</th><th>Expected</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                <tr v-for="r in plateHistory" :key="r.id">
                  <td class="mono" style="font-size:12px;">{{ r.payment_date }}</td>
                  <td class="mono" style="color:var(--green)">{{ kes(r.amount_paid) }}</td>
                  <td class="mono">{{ kes(r.expected_remit) }}</td>
                  <td>
                    <span v-if="r.deficit > 0" class="badge badge-red">-{{ kes(r.deficit) }}</span>
                    <span v-else-if="r.surplus > 0" class="badge badge-green">+{{ kes(r.surplus) }}</span>
                    <span v-else class="badge badge-green">✓</span>
                  </td>
                  <td>
                    <button class="btn btn-danger btn-sm" @click="deleteRem(r.id)">🗑</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Plate summary card -->
        <div v-if="plateSummary" class="card" style="margin-top:14px;">
          <div class="card-title">{{ form.plate }} Summary</div>
          <div class="parse-preview">
            <div class="parse-row">
              <span class="parse-key">Payments</span>
              <span class="parse-val">{{ plateSummary.payments }}</span>
            </div>
            <div class="parse-row">
              <span class="parse-key">Total Collected</span>
              <span class="parse-val ok">{{ kes(plateSummary.total_collected) }}</span>
            </div>
            <div class="parse-row">
              <span class="parse-key">Total Expected</span>
              <span class="parse-val">{{ kes(plateSummary.total_expected) }}</span>
            </div>
            <div class="parse-row">
              <span class="parse-key">Total Deficit</span>
              <span class="parse-val" :class="plateSummary.total_deficit > 0 ? 'warn' : 'ok'">
                {{ kes(plateSummary.total_deficit) }}
              </span>
            </div>
            <div class="parse-row">
              <span class="parse-key">Performance</span>
              <span class="parse-val" :style="{ color: perfColor(plateSummary.perf_pct) }">
                {{ plateSummary.perf_pct }}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useMainStore } from '@/stores/main'
import { parseMpesa, getDayType, expectedRemit, kes, toDateKey } from '@/utils/mpesa'
import { catBadgeClass, perfColor, formatDate } from '@/utils/ui'

const store = useMainStore()

const form = reactive({ plate: '', mpesaRaw: '', manualDate: '' })
const saving = ref(false)
const alert  = reactive({ msg: '', type: 'info' })

const parsed = reactive({
  code: null, amount: null, date: null,
  dayType: 'normal', expectedRemit: 0,
  deficit: 0, surplus: 0
})

function onPlateChange() {
  clearParsed()
  form.mpesaRaw = ''
}

function clearParsed() {
  Object.assign(parsed, {
    code: null, amount: null, date: null,
    dayType: 'normal', expectedRemit: 0, deficit: 0, surplus: 0
  })
}

function parseSms() {
  clearParsed()
  if (!form.mpesaRaw.trim()) return

  const result = parseMpesa(form.mpesaRaw)
  const rk = store.rickshaws.find(r => r.plate_number === form.plate)

  parsed.code   = result.code
  parsed.amount = result.amount
  parsed.date   = result.date

  const dateToUse = result.date || (form.manualDate ? new Date(form.manualDate) : null)

  if (dateToUse && rk) {
    parsed.dayType      = getDayType(dateToUse, store.holidaySet)
    parsed.expectedRemit = expectedRemit(rk.daily_remit, parsed.dayType)

    if (parsed.amount !== null) {
      const diff = parsed.amount - parsed.expectedRemit
      parsed.deficit  = diff < 0 ? Math.abs(diff) : 0
      parsed.surplus  = diff > 0 ? diff : 0
    }
  }
}

watch(() => form.manualDate, parseSms)

const dayTypeBadge = computed(() => {
  if (parsed.dayType === 'sunday')  return 'badge-blue'
  if (parsed.dayType === 'holiday') return 'badge-purple'
  return 'badge-green'
})

const canSave = computed(() => {
  const hasPlate = !!form.plate
  const hasAmount = parsed.amount !== null
  const hasDate = !!(parsed.date || form.manualDate)
  return hasPlate && hasAmount && hasDate
})

async function saveRecord() {
  if (!canSave.value) return
  saving.value = true
  alert.msg = ''

  try {
    const rk = store.rickshaws.find(r => r.plate_number === form.plate)
    const payDate = parsed.date || new Date(form.manualDate)

    await store.saveRemittance({
      plate_number:   form.plate,
      rickshaw_id:    rk?.id || '',
      operator_id:    rk?.operator_id || '',
      operator_name:  rk?.operator_name || '',
      mpesa_message:  form.mpesaRaw,
      mpesa_code:     parsed.code,
      amount_paid:    parsed.amount,
      payment_date:   payDate,
      day_type:       parsed.dayType,
      expected_remit: parsed.expectedRemit,
      deficit:        parsed.deficit,
      surplus:        parsed.surplus
    })

    alert.msg  = '✓ Remittance saved successfully!'
    alert.type = 'success'
    form.mpesaRaw  = ''
    form.manualDate = ''
    clearParsed()
  } catch (e) {
    alert.msg  = '✗ Error: ' + e.message
    alert.type = 'error'
  } finally {
    saving.value = false
  }
}

async function deleteRem(id) {
  if (confirm('Delete this remittance record?')) {
    await store.deleteRemittance(id)
  }
}

const plateHistory = computed(() =>
  store.remittances
    .filter(r => r.plate_number === form.plate)
    .slice(0, 20)
)

const plateSummary = computed(() =>
  form.plate ? store.profitLoss.find(p => p.plate_number === form.plate) : null
)

function fmtDate(d) {
  return formatDate(d)
}
</script>
