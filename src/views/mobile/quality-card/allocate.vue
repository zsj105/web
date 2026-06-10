<template>
  <div class="page-container">
    <div class="header-card glass-morphism">
      <div class="header-content">
        <div class="title-wrap">
          <div class="title">品控卡分配</div>
          <div class="subtitle">查看余额及分配品控卡</div>
        </div>
        <el-button type="primary" size="large" @click="showAllocate = true" class="action-btn" v-if="userRoles.includes('管理员')">
          <el-icon><Plus /></el-icon>发放补充品控卡
        </el-button>
      </div>
    </div>

    <!-- 角色信息展示 -->
    <div class="role-info" v-if="userRoles.length > 0">
      <el-tag v-for="role in userRoles" :key="role" :type="getRoleTagType(role)" size="small" class="m-r-8 m-b-8">{{ role }}</el-tag>
    </div>

    <div class="search-bar">
      <div class="search-row">
        <el-input 
          v-model="searchName" 
          placeholder="搜索持卡主体..." 
          clearable 
          @input="debounceFilter"
          :prefix-icon="Search" 
          style="flex: 1; max-width: 200px;"
        />
      </div>
    </div>

    <div class="table-wrapper">
      <el-table :data="filteredList" size="small" border stripe v-loading="loading" style="width: 100%">
        <el-table-column label="持卡主体" width="150" fixed>
          <template #default="{ row }">
            <div class="owner-info">
              <div class="small-avatar">{{ row.user_name?.substring(0,1) }}</div>
              <span class="name">{{ row.user_name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="主体类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.user_type === 2 ? 'success' : 'primary'" size="small">
              {{ row.user_type === 2 ? '私顾' : 'B级' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="可用张数" width="160">
          <template #default="{ row }">
            <div class="balance-split">
              <el-tag size="small" type="success">初始: {{ row.initial_balance }}</el-tag>
              <el-tag size="small" type="warning">补充: {{ row.supplement_balance }}</el-tag>
            </div>
            <div class="total-bal">总计: {{ row.initial_balance + row.supplement_balance }} 张</div>
          </template>
        </el-table-column>
        <el-table-column label="累计金额" width="100">
          <template #default="{ row }">
            <span class="amount-text">¥{{ row.total_amount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="viewRecords(row)">明细</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 发放弹窗 -->
    <el-dialog v-model="showAllocate" title="发放补充品控卡" width="500px" destroy-on-close>
      <QualityCardAllocateForm @success="handleSuccess" />
    </el-dialog>

    <!-- 明细抽屉 -->
    <el-drawer v-model="showHistory" :title="`【${currentUser?.user_name}】品控卡流水`" direction="rtl" size="80%">
      <QualityCardRecordList :userType="currentUser?.user_type" :userId="currentUser?.user_id" />
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import QualityCardAllocateForm from './modules/QualityCardAllocateForm.vue'
import QualityCardRecordList from './modules/QualityCardRecordList.vue'
import { Plus, Search } from '@element-plus/icons-vue'
import { getBalanceList, getUserRole } from '@/api/quality-card'

const router = useRouter()
const loading = ref(false)
const showAllocate = ref(false)
const showHistory = ref(false)
const allList = ref([])
const filteredList = ref([])
const currentUser = ref(null)
const searchName = ref('')
const userRoles = ref([])

let debounceTimer = null
const debounceFilter = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    filterData()
  }, 150)
}

const fetchData = async () => {
  loading.value = true
  try {
    // 分别获取B级和私顾的数据
    const [resB, resSG] = await Promise.all([
      getBalanceList({ userType: 3, page: 1, size: 9999 }),
      getBalanceList({ userType: 2, page: 1, size: 9999 })
    ])
    // 合并数据
    const listB = resB.data || []
    const listSG = resSG.data || []
    allList.value = [...listB, ...listSG]
    filteredList.value = allList.value
  } finally {
    loading.value = false
  }
}

const filterData = () => {
  if (!searchName.value) {
    filteredList.value = allList.value
    return
  }
  const keyword = searchName.value.toLowerCase().trim()
  filteredList.value = allList.value.filter(item => 
    item.user_name?.toLowerCase().includes(keyword)
  )
}

const viewRecords = (item) => {
  currentUser.value = item
  showHistory.value = true
}

const handleSuccess = () => {
  showAllocate.value = false
  fetchData()
}

// 获取当前用户角色
const fetchUserRole = async () => {
  try {
    const res = await getUserRole()
    if (res.data && res.data.roles) {
      userRoles.value = res.data.roles
    }
    // 非管理员不能访问此页面
    if (!userRoles.value.includes('管理员')) {
      router.push('/mobile/quality-card')
    }
  } catch (err) {
    console.error('获取用户角色失败:', err)
  }
}

// 获取角色标签颜色
const getRoleTagType = (role) => {
  const map = {
    '私顾': 'success',
    'B级': 'primary',
    'C级': 'warning',
    '管理员': 'danger'
  }
  return map[role] || 'info'
}

onMounted(() => {
  fetchUserRole()
  fetchData()
})
</script>

<style scoped>
.page-container { padding: 12px; background: #f8fafc; min-height: 100vh; }
.header-card { padding: 20px; margin-bottom: 16px; }
.header-content { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.title { font-size: 18px; font-weight: 800; color: #1e293b; }
.subtitle { font-size: 12px; color: #94a3b8; margin-top: 4px; }
.action-btn { border-radius: 12px; font-weight: 700; height: 40px; font-size: 14px; }

.role-info {
  margin-bottom: 16px;
  padding: 8px 12px;
  background: white;
  border-radius: 12px;
  display: flex;
  flex-wrap: wrap;
}
.m-r-8 { margin-right: 8px; }
.m-b-8 { margin-bottom: 8px; }

.table-wrapper { background: white; padding: 16px; overflow: hidden; border-radius: 12px; }
.search-bar { background: white; padding: 0 16px 16px 16px; }

.owner-info { display: flex; align-items: center; gap: 8px; }
.small-avatar { 
  width: 28px; 
  height: 28px; 
  border-radius: 50%; 
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white; 
  display: flex; 
  align-items: center; 
  justify-content: center;
  font-weight: 800; 
  font-size: 12px;
}
.name { font-size: 13px; font-weight: 700; color: #334155; }

.balance-split { display: flex; gap: 4px; margin-bottom: 4px; }
.total-bal { font-size: 11px; color: #94a3b8; font-weight: 700; }
.amount-text { font-size: 13px; font-weight: 800; color: #dc2626; }

.glass-morphism {
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}
</style>
