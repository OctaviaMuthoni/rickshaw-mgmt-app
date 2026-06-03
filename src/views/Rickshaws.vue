<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">Rickshaws</h1>
      <p class="page-subtitle">Manage your fleet with full control and tracking</p>
    </div>

    <div class="page-content">
      <div class="flex-between">
        <h3 class="section-title">Fleet ({{ store.rickshaws.length }} vehicles)</h3>
        <button class="btn btn-primary" @click="showDialog = true">➕ Add Rickshaw</button>
      </div>

      <div v-if="store.rickshaws.length === 0" class="alert alert-info">
        No rickshaws yet. Add one to get started.
      </div>
      <div v-else class="rickshaws-list">
        <div v-for="rk in store.rickshaws" :key="rk.id" class="rickshaw-item">
          <div class="rickshaw-item-main" @click="goToDetail(rk.id)">
            <div class="rickshaw-visual">
              <img :src="rk.image_url || 'https://via.placeholder.com/60x40?text=Tuk'" class="fleet-img" />
              <div class="rickshaw-plate">{{ rk.plate_number }}</div>
            </div>
            <div class="rickshaw-info">
              <div class="rickshaw-operator">{{ rk.operator_name || 'Unassigned' }}</div>
              <div class="rickshaw-meta">Chassis: {{ rk.chassis_number || 'N/A' }} · Insurance: {{ rk.insurance_expiry || 'No Policy' }}</div>
            </div>
          </div>
          <div class="rickshaw-actions">
            <button class="btn btn-ghost btn-sm" @click.stop="editRickshaw(rk)">✏️</button>
            <button class="btn btn-danger btn-sm" @click.stop="deleteRkConfirm(rk.id)">🗑</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Add/Edit Dialog ──────────────────────────────────────────── -->
    <div v-if="showDialog" class="dialog-overlay" @click.self="closeDialog">
      <div class="dialog">
        <div class="dialog-header">
          <h2 class="dialog-title">{{ editingRk ? 'Edit Rickshaw' : 'Add New Rickshaw' }}</h2>
          <button class="dialog-close" @click="closeDialog">✕</button>
        </div>

        <div class="dialog-body">
          <div class="form-group">
            <label class="form-label">Plate Number</label>
            <input v-model="form.plate_number" class="form-control" placeholder="KBZ 123A" />
          </div>
          <div class="form-group">
            <label class="form-label">Chassis Number</label>
            <input v-model="form.chassis_number" class="form-control" placeholder="VIN / Chassis #" />
          </div>
          <div class="form-group">
            <label class="form-label">Insurance Expiry</label>
            <input v-model="form.insurance_expiry" type="date" class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Operator (optional)</label>
            <select v-model="form.operator_id" class="form-control">
              <option value="">— None —</option>
              <option v-for="op in store.operators" :key="op.id" :value="op.id">
                {{ op.name }} · {{ op.phone }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Daily Remittance (KES)</label>
            <input v-model.number="form.daily_remit" type="number" min="0" class="form-control" placeholder="700" />
          </div>
          <div class="form-group">
            <label class="form-label">Status</label>
            <select v-model="form.status" class="form-control">
              <option value="active">Active</option>
              <option value="sold">Sold</option>
              <option value="maintenance">Under Maintenance</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Notes</label>
            <input v-model="form.notes" class="form-control" placeholder="Any notes…" />
          </div>
          <div v-if="alert.msg" :class="['alert','alert-'+alert.type]">{{ alert.msg }}</div>
        </div>

        <div class="dialog-footer">
          <button class="btn btn-ghost" @click="closeDialog">Cancel</button>
          <button class="btn btn-primary" :disabled="!form.plate_number || !form.daily_remit" @click="saveRickshaw">
            {{ editingRk ? '💾 Update' : '➕ Add' }} Rickshaw
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useMainStore } from '@/stores/main'

const store = useMainStore()
const router = useRouter()

const showDialog = ref(false)
const editingRk = ref(null)
const alert = reactive({ msg: '', type: 'info' })

const form = reactive({
  plate_number: '',
  chassis_number: '',
  insurance_expiry: '',
  operator_id: '',
  daily_remit: 700,
  status: 'active',
  notes: ''
})

function editRickshaw(rk) {
  editingRk.value = rk
  Object.assign(form, {
    plate_number: rk.plate_number,
    chassis_number: rk.chassis_number || '',
    insurance_expiry: rk.insurance_expiry || '',
    operator_id: rk.operator_id || '',
    daily_remit: rk.daily_remit,
    status: rk.status || 'active',
    notes: rk.notes || ''
  })
  showDialog.value = true
}

function closeDialog() {
  showDialog.value = false
  editingRk.value = null
  Object.assign(form, { plate_number: '', chassis_number: '', insurance_expiry: '', operator_id: '', daily_remit: 700, status: 'active', notes: '' })
  alert.msg = ''
}

async function saveRickshaw() {
  try {
    const op = store.operators.find(o => o.id === form.operator_id)
    const data = {
      plate_number: form.plate_number.toUpperCase().trim(),
      chassis_number: form.chassis_number.trim(),
      insurance_expiry: form.insurance_expiry,
      operator_id: form.operator_id || null,
      operator_name: op ? op.name : null,
      daily_remit: Number(form.daily_remit),
      status: form.status,
      notes: form.notes
    }

    if (editingRk.value) {
      await store.updateRickshaw(editingRk.value.id, data)
      alert.msg = '✓ Rickshaw updated!'
    } else {
      data.active = true
      await store.addRickshaw(data)
      alert.msg = '✓ Rickshaw added!'
    }
    alert.type = 'success'

    setTimeout(() => {
      closeDialog()
    }, 500)
  } catch (e) {
    alert.msg = '✗ ' + e.message
    alert.type = 'error'
  }
}

async function deleteRkConfirm(id) {
  if (confirm('Delete this rickshaw?')) {
    try {
      await store.deleteRickshaw(id)
    } catch (e) {
      alert.msg = '✗ Delete failed: ' + e.message
      alert.type = 'error'
    }
  }
}

function goToDetail(id) {
  router.push(`/rickshaws/${id}`)
}

function statusBadge(status) {
  const statusMap = {
    active: 'badge badge-green',
    sold: 'badge badge-red',
    maintenance: 'badge badge-amber'
  }
  return statusMap[status] || 'badge badge-blue'
}
</script>
