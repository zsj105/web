<template>
  <div class="allocate-form">
    <el-form :model="form" :rules="rules" ref="formRef" label-position="top">
      <el-form-item label="分配类型" prop="user_type">
        <el-select v-model="form.user_type" placeholder="请选择分配类型" style="width: 100%" @change="handleTypeChange">
          <el-option :key="3" label="B级" :value="3" />
          <el-option :key="2" label="私人旅游顾问" :value="2" />
        </el-select>
      </el-form-item>

      <el-form-item label="持卡主体" prop="user_id">
        <el-select v-model="form.user_id" placeholder="请选择持卡主体" style="width: 100%" filterable :filter-method="filterUsers" @change="handleUserChange">
          <el-option
            v-for="item in filteredUserOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="卡片类型">
        <div class="card-type-static">
          <el-icon><Star /></el-icon>
          <span>补充品控卡</span>
          <span class="tier-badge">第{{ supplementTimes + 1 }}次购买</span>
          <span class="unit-price">¥{{ unitPrice }}/张</span>
        </div>
      </el-form-item>

      <el-form-item label="发放张数" prop="initial_balance">
        <div class="amount-stepper">
          <el-input-number v-model="form.initial_balance" :min="1" :max="5" style="width: 100%" />
          <div class="quick-btns">
            <el-tag @click="form.initial_balance = 1" class="pointer">+1</el-tag>
            <el-tag @click="form.initial_balance = 3" class="pointer">+3</el-tag>
            <el-tag @click="form.initial_balance = 5" class="pointer">+5</el-tag>
          </div>
          <div class="price-summary">
            单价: ¥{{ unitPrice }}/张 × {{ form.initial_balance }} 张 = 
            <span class="total-price">¥{{ form.initial_balance * unitPrice }}</span>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="发放说明" prop="remark">
        <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入分配原因..." />
      </el-form-item>

      <div class="submit-section">
        <el-button type="primary" :loading="loading" @click="handleSubmit" class="main-submit-btn">确认发放</el-button>
      </div>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getSGLeaders, getSGUsers, getSupplementPrice, allocate } from '@/api/quality-card'
import { ElMessage } from 'element-plus'
import { Star } from '@element-plus/icons-vue'

const emit = defineEmits(['success'])
const loading = ref(false)
const formRef = ref(null)
const userOptions = ref([])
const filteredUserOptions = ref([])
const filterText = ref('')
const unitPrice = ref(3000)
const supplementTimes = ref(0)

const form = ref({
  user_type: 3,
  user_id: '',
  submit_user_id: '',
  user_name: '',
  card_source: 2,
  initial_balance: 1,
  remark: '',
  b_org_id: null,
  c_org_id: null
})

const rules = {
  user_type: [{ required: true, message: '请选择分配类型', trigger: 'change' }],
  user_id: [{ required: true, message: '请选择持卡主体', trigger: 'change' }],
  initial_balance: [{ required: true, message: '请输入张数', trigger: 'blur' }]
}

const fetchUserOptions = async () => {
  try {
    userOptions.value = []
    
    // 根据分配类型获取不同用户
    if (form.value.user_type === 3) {
      // B级领导
      const res = await getSGLeaders()
      userOptions.value = (res.data || [])
        .filter(item => item.user_type === 3)
        .map(item => ({
          value: `${item.userid}_${item.b_org_id}`,
          userid: item.userid,
          label: item.name,
          user_type: item.user_type,
          b_org_id: item.b_org_id || null
        }))
    } else if (form.value.user_type === 2) {
      // 私顾
      const res = await getSGUsers()
      userOptions.value = (res.data || []).map(item => ({
        value: item.userid,
        label: item.name,
        user_type: item.user_type,
        c_org_id: item.c_org_id || null,
        b_org_id: item.b_org_id || null
      }))
    }
    filteredUserOptions.value = userOptions.value
  } catch (err) {
    console.error('获取用户列表失败:', err)
  }
}

const handleTypeChange = () => {
  form.value.user_id = ''
  form.value.submit_user_id = ''
  form.value.user_name = ''
  form.value.b_org_id = null
  form.value.c_org_id = null
  fetchUserOptions()
}

const filterUsers = (val) => {
  filterText.value = val || ''
  if (!filterText.value) {
    filteredUserOptions.value = userOptions.value
    return
  }
  const keyword = filterText.value.toLowerCase()
  filteredUserOptions.value = userOptions.value.filter(item => {
    const label = (item.label || '').toLowerCase()
    const name = label.split('（')[0].toLowerCase()
    return label.includes(keyword) || name.includes(keyword)
  })
}

const fetchSupplementPrice = async () => {
  try {
    const res = await getSupplementPrice({ userType: form.value.user_type, userId: form.value.submit_user_id, cOrgId: form.value.c_org_id, bOrgId: form.value.b_org_id })
    if (res.code === 0 && res.data) {
      supplementTimes.value = res.data.supplement_times
      unitPrice.value = res.data.unit_price
    }
  } catch (err) {
    console.error('获取阶梯价格失败:', err)
  }
}

const handleUserChange = (val) => {
  const user = userOptions.value.find(o => o.value === val)
  if (user) {
    form.value.user_name = user.label
    form.value.user_type = user.user_type
    form.value.submit_user_id = user.userid || val
    form.value.b_org_id = user.b_org_id || null
    form.value.c_org_id = user.c_org_id || null
    fetchSupplementPrice()
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const res = await allocate({
          user_type: form.value.user_type,
          user_id: form.value.submit_user_id,
          user_name: form.value.user_name,
          amount: form.value.initial_balance,
          card_source: form.value.card_source,
          b_org_id: form.value.b_org_id,
          c_org_id: form.value.c_org_id
        })
        if (res.code === 0) {
          ElMessage.success('分配成功')
          emit('success')
        }
      } finally {
        loading.value = false
      }
    }
  })
}

onMounted(fetchUserOptions)
</script>

<style scoped>
.allocate-form { padding: 4px; }

.card-type-static {
  display: flex; align-items: center; gap: 8px;
  background: #fefce8; border: 1px solid #fde68a;
  border-radius: 12px; padding: 10px 16px;
  font-size: 14px; font-weight: 700; color: #92400e;
  width: 100%;
}
.card-type-static .tier-badge {
  font-size: 11px; color: #fff; background: #d97706;
  border-radius: 10px; padding: 0 8px; line-height: 20px;
}
.card-type-static .unit-price {
  margin-left: auto; font-size: 13px; color: #d97706;
}

.amount-stepper { display: flex; flex-direction: column; gap: 8px; }
.quick-btns { display: flex; gap: 8px; }
.pointer { cursor: pointer; }
.price-summary {
  font-size: 14px; color: #475569; font-weight: 600;
  background: #f8fafc; border-radius: 8px; padding: 8px 12px;
  text-align: center;
}
.price-summary .total-price { color: #dc2626; font-size: 16px; font-weight: 800; }

.submit-section { margin-top: 32px; }
.main-submit-btn { width: 100%; height: 50px; border-radius: 16px; font-size: 16px; font-weight: 800; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
</style>
