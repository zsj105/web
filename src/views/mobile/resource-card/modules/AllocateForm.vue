<template>
  <div class="allocate-form">
    <el-form :model="form" :rules="rules" ref="formRef" label-position="top">
      <!-- 卡片类型选择 -->
      <el-form-item label="资源卡类型" prop="card_type">
        <div class="card-type-grid">
          <div 
            v-for="type in cardTypes" 
            :key="type.id" 
            class="type-item" 
            :class="{ active: form.card_type === type.id }"
            @click="handleTypeChange(type)"
          >
            <div class="icon-box" :style="{ background: type.color }">
              <el-icon><component :is="type.icon" /></el-icon>
            </div>
            <div class="name">{{ type.name }}</div>
            <div class="price">¥{{ type.price }}/张</div>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="分配对象" prop="leader_name">
        <el-select v-model="form.leader_name" placeholder="点击选择" style="width: 100%" filterable @change="handleLeaderChange">
          <el-option
            v-for="item in leaders"
            :key="item.leader_name"
            :label="item.leader_name"
            :value="item.leader_name"
          />
        </el-select>
      </el-form-item>


      <el-form-item label="发放张数" prop="amount">
        <div class="amount-stepper">
          <el-input-number v-model="form.amount" :min="1" :max="100" style="width: 100%" />
          <div class="quick-btns">
            <el-tag @click="form.amount = 5" class="pointer">+5</el-tag>
            <el-tag @click="form.amount = 10" class="pointer">+10</el-tag>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="发放说明" prop="remark">
        <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入分配原因或特别说明..." />
      </el-form-item>

      <div class="submit-section">
        <el-button type="primary" :loading="loading" @click="handleSubmit" class="main-submit-btn">确认发放</el-button>
      </div>
    </el-form>

    <!-- 历史明细抽屉 -->
    <el-drawer v-model="showHistory" title="负责人流水记录" direction="btt" size="70%" class="mobile-drawer">
      <RecordList :leaderId="form.leader_id" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getLeaderBalances, allocateToLeader } from '@/api/resource-card'
import { ElMessage } from 'element-plus'
import { Ticket, Star, Connection } from '@element-plus/icons-vue'
import RecordList from './RecordList.vue'

const emit = defineEmits(['success'])
const loading = ref(false)
const showHistory = ref(false)
const formRef = ref(null)
const leaders = ref([])

const cardTypes = [
  { id: 1, name: '初始资源卡', price: 600, icon: Ticket, color: '#3b82f6' },
  { id: 2, name: '补充资源卡', price: 900, icon: Star, color: '#f59e0b' }
]

const form = ref({
  card_type: 1,
  leader_id: '',
  leader_name: '',
  amount: 1,
  remark: '',
  card_source: 1,
  unit_price: 600
})

const handleTypeChange = (type) => {
  form.value.card_type = type.id
  form.value.unit_price = type.price
  form.value.card_source = type.id
}

const rules = {
  leader_name: [{ required: true, message: '请选择负责人', trigger: 'change' }],
  card_type: [{ required: true, message: '请选择卡片类型', trigger: 'change' }],
  amount: [{ required: true, message: '请输入张数', trigger: 'blur' }]
}

const fetchLeaders = async () => {
  const res = await getLeaderBalances({ limit: 9999 })
  leaders.value = res.data || []
}

const handleLeaderChange = (val) => {
  const target = leaders.value.find(l => l.leader_name === val)
  form.value.leader_name = val
  form.value.leader_id = target ? target.leader_id : ''
}

const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const res = await allocateToLeader(form.value)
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

onMounted(fetchLeaders)
</script>

<style scoped>
.allocate-form { padding: 4px; }

.card-type-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 8px; }
.type-item {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px 8px;
  text-align: center;
  transition: all 0.2s;
  cursor: pointer;
}
.type-item.active { border-color: #3b82f6; background: #eff6ff; }
.type-item .icon-box {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  margin: 0 auto 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 18px;
}
.type-item .name { font-size: 13px; font-weight: 700; color: #1e293b; margin-bottom: 2px; }
.type-item .price { font-size: 11px; color: #64748b; }
.type-item.active .name { color: #3b82f6; }
.type-item.active .price { color: #3b82f6; opacity: 0.8; }


.amount-stepper { display: flex; flex-direction: column; gap: 8px; }
.quick-btns { display: flex; gap: 8px; }
.pointer { cursor: pointer; }

.submit-section { margin-top: 32px; }
.main-submit-btn { width: 100%; height: 50px; border-radius: 16px; font-size: 16px; font-weight: 800; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
</style>
