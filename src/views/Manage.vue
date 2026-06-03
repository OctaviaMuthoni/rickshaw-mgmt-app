<template>
  <div>
    <div class="page-header">
      <h1 class="page-title">Manage</h1>
      <p class="page-subtitle">Configure system users, operators, and holidays</p>
    </div>

    <div class="page-content">
      <div class="tabs">
        <div class="tab" :class="{ active: tab === 'users' }" @click="tab = 'users'">👥 Users</div>
        <div class="tab" :class="{ active: tab === 'operators' }" @click="tab = 'operators'">👤 Operators</div>
        <div class="tab" :class="{ active: tab === 'holidays' }" @click="tab = 'holidays'">📅 Holidays</div>
      </div>

      <!-- ── Users ──────────────────────────────────────────── -->
      <div v-if="tab === 'users'" class="tab-content">
        <div class="flex-between" style="margin-bottom: 20px;">
          <h3 class="section-title">System Access Control</h3>
          <button class="btn btn-primary btn-sm" @click="showAddUser = true">➕ Add User</button>
        </div>

        <div v-if="usersLoading" class="loading-state">
          <div class="spinner"></div>
          <p>Loading system users...</p>
        </div>

        <div v-else>
        <div class="card">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Last Login</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody v-if="users.length > 0">
                <tr v-for="user in users" :key="user.id">
                  <td>
                    <div class="user-cell">
                      <img :src="user.avatar_url || `https://ui-avatars.com/api/?name=${user.name}&background=random`" class="user-avatar" />
                      <div class="user-info">
                        <div class="user-name">{{ user.name }}</div>
                        <div class="user-email">{{ user.email }}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="badge" :class="user.role === 'admin' ? 'badge-purple' : 'badge-blue'">{{ user.role }}</span></td>
                  <td class="mono">{{ user.lastLogin || 'Never' }}</td>
                  <td><span class="status-dot" :class="user.active ? 'active' : 'inactive'"></span> {{ user.active ? 'Active' : 'Disabled' }}</td>
                  <td>
                    <button class="btn-secondary btn-sm">Edit</button>
                  </td>
                </tr>
              </tbody>
              <tbody v-else>
                <tr>
                  <td colspan="5" class="text-center">No users found in the system.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        </div>

        <!-- Add User Modal -->
        <div v-if="showAddUser" class="modal-overlay">
          <div class="modal-card">
            <div class="modal-header">
              <h2>Add New System User</h2>
              <button class="btn-close" @click="showAddUser = false">×</button>
            </div>
            <form @submit.prevent="saveUser" class="modal-body">
              <div class="form-group">
                <label>Full Name</label>
                <input v-model="newUser.name" required placeholder="Enter name" />
              </div>
              <div class="form-group">
                <label>Email Address</label>
                <input v-model="newUser.email" type="email" required placeholder="email@company.com" />
              </div>
              <div class="form-group">
                <label>Initial Password</label>
                <input v-model="newUser.password" type="password" required placeholder="••••••••" />
              </div>
              <div class="form-group">
                <label>Role</label>
                <select v-model="newUser.role">
                  <option value="manager">Manager</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" @click="showAddUser = false">Cancel</button>
                <button type="submit" class="btn btn-primary" :disabled="usersSaving">
                  {{ usersSaving ? 'Saving...' : 'Create User' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- ── Operators ──────────────────────────────────────────── -->
      <div v-if="tab === 'operators'" class="tab-content">
        <div class="flex-between">
          <h3 class="section-title">Registered Operators ({{ store.operators.length }})</h3>
          <button class="btn btn-primary" @click="showOpDialog = true">➕ Add Operator</button>
        </div>

        <div v-if="store.operators.length === 0" class="alert alert-info">No operators yet. Add one to get started.</div>
        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr><th></th><th>Name</th><th>Phone</th><th>Plate</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              <tr v-for="op in store.operators" :key="op.id">
                <td style="text-align:center;">
                  <div class="operator-avatar" :style="{ backgroundImage: op.image_url ? `url(${op.image_url})` : 'none' }">
                    {{ !op.image_url ? op.name.charAt(0).toUpperCase() : '' }}
                  </div>
                </td>
                <td>{{ op.name }}</td>
                <td class="mono" style="font-size:12px;">{{ op.phone }}</td>
                <td class="mono" style="color:var(--accent)">{{ op.assigned_plate || '—' }}</td>
                <td><span :class="op.active ? 'badge badge-green' : 'badge badge-red'">{{ op.active ? 'Active' : 'Off' }}</span></td>
                <td>
                  <button class="btn btn-ghost btn-sm" @click="editOperator(op)">✏️</button>
                  <button class="btn btn-danger btn-sm" @click="deleteOpConfirm(op.id)">🗑</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ── Holidays ───────────────────────────────────────────── -->
      <div v-if="tab === 'holidays'" class="tab-content">
        <div class="alert alert-info" style="margin-bottom: 20px;">
          📋 Holidays require <strong>half remittance</strong>. Sundays are automatically zero — no need to list them here.
        </div>

        <div class="flex-between">
          <h3 class="section-title">Configured Holidays ({{ store.holidays.length }})</h3>
          <button class="btn btn-primary" @click="showHolDialog = true">➕ Add Holiday</button>
        </div>

        <div v-if="store.holidays.length === 0" class="alert alert-info">No holidays configured.</div>
        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Name</th><th>Remit</th><th></th></tr></thead>
            <tbody>
              <tr v-for="h in sortedHolidays" :key="h.id">
                <td class="mono">{{ h.date }}</td>
                <td>{{ h.name }}</td>
                <td><span class="badge badge-purple">½ Rate</span></td>
                <td><button class="btn btn-danger btn-sm" @click="delHoliday(h.id)">🗑</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ── Operator Dialog ──────────────────────────────────────────── -->
    <div v-if="showOpDialog" class="dialog-overlay" @click.self="closeOpDialog">
      <div class="dialog">
        <div class="dialog-header">
          <h2 class="dialog-title">{{ editingOp ? 'Edit Operator' : 'Add New Operator' }}</h2>
          <button class="dialog-close" @click="closeOpDialog">✕</button>
        </div>

        <div class="dialog-body">
          <!-- Profile Image Upload -->
          <div class="form-group">
            <label class="form-label">Profile Image</label>
            <div class="image-upload-box" @click="triggerFileInput" @dragover.prevent @drop="handleImageDrop">
              <input ref="fileInput" type="file" accept="image/*" style="display:none;" @change="handleImageSelect" />
              <div v-if="opForm.imagePreview" class="image-preview" :style="{ backgroundImage: `url(${opForm.imagePreview})` }"></div>
              <div v-else class="image-placeholder">
                <span style="font-size: 24px;">📸</span>
                <span>Drag & drop or click to upload</span>
              </div>
            </div>
            <button v-if="opForm.imagePreview" class="btn btn-ghost btn-sm" style="margin-top: 8px;" @click="clearImage">Clear Image</button>
          </div>

          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input v-model="opForm.name" class="form-control" placeholder="John Kamau Mwangi" />
          </div>
          <div class="form-group">
            <label class="form-label">Phone (M-Pesa registered)</label>
            <input v-model="opForm.phone" class="form-control" placeholder="0712345678" />
          </div>
          <div class="form-group">
            <label class="form-label">National ID</label>
            <input v-model="opForm.national_id" class="form-control" placeholder="12345678" />
          </div>
          <div v-if="opAlert.msg" :class="['alert','alert-'+opAlert.type]">{{ opAlert.msg }}</div>
        </div>

        <div class="dialog-footer">
          <button class="btn btn-ghost" @click="closeOpDialog">Cancel</button>
          <button class="btn btn-primary" :disabled="!opForm.name || !opForm.phone" @click="saveOperator">
            {{ editingOp ? '💾 Update' : '➕ Add' }} Operator
          </button>
        </div>
      </div>
    </div>

    <!-- ── Holiday Dialog ──────────────────────────────────────────── -->
    <div v-if="showHolDialog" class="dialog-overlay" @click.self="showHolDialog = false">
      <div class="dialog">
        <div class="dialog-header">
          <h2 class="dialog-title">Add Holiday</h2>
          <button class="dialog-close" @click="showHolDialog = false">✕</button>
        </div>

        <div class="dialog-body">
          <div class="form-group">
            <label class="form-label">Date</label>
            <input type="date" v-model="holForm.date" class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label">Holiday Name</label>
            <input v-model="holForm.name" class="form-control" placeholder="e.g. Madaraka Day" />
          </div>
          <div v-if="holAlert.msg" :class="['alert','alert-'+holAlert.type]">{{ holAlert.msg }}</div>
        </div>

        <div class="dialog-footer">
          <button class="btn btn-ghost" @click="showHolDialog = false">Cancel</button>
          <button class="btn btn-primary" :disabled="!holForm.date || !holForm.name" @click="addHoliday">
            ➕ Add Holiday
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, defineProps, watch } from 'vue'
import { useMainStore } from '@/stores/main'

const store = useMainStore()
const props = defineProps({
  tabName: {
    type: String,
    default: 'users'
  }
})

const tab = ref(props.tabName)

watch(() => props.tabName, (newTab) => {
  if (newTab) tab.value = newTab
})

// ── Users management ────────────────────────────────────────
const users = ref([])
const usersLoading = ref(true)
const usersSaving = ref(false)
const showAddUser = ref(false)

const newUser = reactive({
  name: '',
  email: '',
  password: '',
  role: 'manager'
})

async function fetchUsers() {
  usersLoading.value = true
  try {
    users.value = await apiJson('/api/users')
  } catch (err) {
    console.error(err)
  } finally {
    usersLoading.value = false
  }
}

async function saveUser() {
  usersSaving.value = true
  try {
    await apiJson('/api/users', {
      method: 'POST',
      body: JSON.stringify(newUser)
    })
    showAddUser.value = false
    newUser.name = ''
    newUser.email = ''
    newUser.password = ''
    newUser.role = 'manager'
    fetchUsers()
  } catch (err) {
    console.error(err)
  } finally {
    usersSaving.value = false
  }
}

// Fetch users on mount
await fetchUsers()

// ── Operators management ────────────────────────────────────────
const showOpDialog = ref(false)
const showHolDialog = ref(false)
const editingOp = ref(null)
const fileInput = ref(null)

const opAlert = reactive({ msg: '', type: 'info' })
const holAlert = reactive({ msg: '', type: 'info' })

const opForm = reactive({
  name: '',
  phone: '',
  national_id: '',
  image_url: '',
  imagePreview: null
})

const holForm = reactive({ date: '', name: '' })

const sortedHolidays = computed(() =>
  [...store.holidays].sort((a, b) => a.date.localeCompare(b.date))
)

function editOperator(op) {
  editingOp.value = op
  Object.assign(opForm, {
    name: op.name,
    phone: op.phone,
    national_id: op.national_id || '',
    image_url: op.image_url || '',
    imagePreview: op.image_url || null
  })
  showOpDialog.value = true
}

function closeOpDialog() {
  showOpDialog.value = false
  editingOp.value = null
  Object.assign(opForm, { name: '', phone: '', national_id: '', image_url: '', imagePreview: null })
  opAlert.msg = ''
}

function triggerFileInput() {
  fileInput.value?.click()
}

function handleImageSelect(e) {
  const file = e.target.files?.[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = (event) => {
      opForm.imagePreview = event.target?.result
      opForm.image_url = event.target?.result
    }
    reader.readAsDataURL(file)
  }
}

function handleImageDrop(e) {
  const file = e.dataTransfer.files?.[0]
  if (file && file.type.startsWith('image/')) {
    const reader = new FileReader()
    reader.onload = (event) => {
      opForm.imagePreview = event.target?.result
      opForm.image_url = event.target?.result
    }
    reader.readAsDataURL(file)
  }
}

function clearImage() {
  opForm.imagePreview = null
  opForm.image_url = ''
  if (fileInput.value) fileInput.value.value = ''
}

async function saveOperator() {
  try {
    const data = {
      name: opForm.name,
      phone: opForm.phone,
      national_id: opForm.national_id,
      image_url: opForm.image_url || null
    }

    if (editingOp.value) {
      await store.updateOperator(editingOp.value.id, data)
      opAlert.msg = '✓ Operator updated!'
    } else {
      await store.addOperator(data)
      opAlert.msg = '✓ Operator added!'
    }
    opAlert.type = 'success'

    setTimeout(() => {
      closeOpDialog()
    }, 500)
  } catch (e) {
    opAlert.msg = '✗ ' + e.message
    opAlert.type = 'error'
  }
}

async function deleteOpConfirm(id) {
  if (confirm('Delete this operator?')) {
    try {
      await store.deleteOperator(id)
    } catch (e) {
      opAlert.msg = '✗ Delete failed: ' + e.message
      opAlert.type = 'error'
    }
  }
}

async function addHoliday() {
  try {
    await store.addHoliday({ date: holForm.date, name: holForm.name })
    holAlert.msg = '✓ Holiday added!'
    holAlert.type = 'success'
    setTimeout(() => {
      showHolDialog.value = false
      Object.assign(holForm, { date: '', name: '' })
      holAlert.msg = ''
    }, 500)
  } catch (e) {
    holAlert.msg = '✗ ' + e.message
    holAlert.type = 'error'
  }
}

async function delHoliday(id) {
  if (confirm('Remove this holiday?')) await store.deleteHoliday(id)
}
</script>
