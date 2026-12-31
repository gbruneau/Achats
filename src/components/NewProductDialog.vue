<script setup>
// Dialog for a new product: the name can be corrected and a category chosen.
// From the list (toList), it is added to the products and to the list; from
// Settings, only to the products, and an existing name can't be added again.
// A new category can be typed instead of choosing one; it is created on submit.
import { computed, nextTick, onMounted, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { addCategory, findProductByName, sameName, sortedCategories } from '@/store'
import { t } from '@/i18n'

const props = defineProps({
  name: { type: String, required: true },
  categoryId: { type: String, default: '' },
  toList: { type: Boolean, default: true },
})
const emit = defineEmits(['add', 'cancel'])

const dialog = ref(null)
const nameInput = ref(null)
const name = ref(props.name.trim())
const category = ref(sortedCategories.value.some((c) => c.id === props.categoryId) ? props.categoryId : '')
const newCategory = ref(false)
const categoryName = ref('')
const categoryInput = ref(null)
// A typed category that already exists is used as is.
const sameCategory = computed(() =>
  newCategory.value && categoryName.value.trim()
    ? sortedCategories.value.find((c) => sameName(c.name, categoryName.value))
    : null,
)

function startNewCategory() {
  newCategory.value = true
  nextTick(() => categoryInput.value?.focus())
}
function cancelNewCategory() {
  newCategory.value = false
  categoryName.value = ''
}

// The corrected name may be a product that already exists.
const existing = computed(() => (name.value.trim() ? findProductByName(name.value) : null))
const existingCategory = computed(
  () => sortedCategories.value.find((c) => c.id === existing.value?.categoryId)?.name ?? t('common.noCategory'),
)

onMounted(() => {
  dialog.value.showModal()
  nameInput.value?.focus()
  nameInput.value?.select()
})

const blocked = computed(
  () =>
    !name.value.trim() ||
    (!props.toList && !!existing.value) ||
    (newCategory.value && !existing.value && !categoryName.value.trim()),
)

function submit() {
  if (blocked.value) return
  let categoryId = category.value || null
  if (newCategory.value && !existing.value) categoryId = addCategory(categoryName.value)?.id ?? null
  emit('add', { name: name.value.trim(), categoryId })
}

function backdrop(event) {
  if (event.target === dialog.value) emit('cancel')
}
</script>

<template>
  <dialog ref="dialog" class="dialog dialog--top" aria-labelledby="new-product-title" @close="emit('cancel')" @click="backdrop">
    <div class="dialog__head">
      <h2 id="new-product-title" class="with-icon"><AppIcon name="add" :size="22" /> {{ t('np.title') }}</h2>
      <button type="button" class="dialog__x" :title="t('common.close')" :aria-label="t('common.close')" @click="emit('cancel')">
        <AppIcon name="close" :size="20" />
      </button>
    </div>

    <form @submit.prevent="submit">
      <label for="new-product-name">{{ t('np.name') }}</label>
      <input id="new-product-name" ref="nameInput" :value="name" autocomplete="off" @input="name = $event.target.value" />

      <label for="new-product-category">{{ t('np.category') }}</label>
      <div v-if="!newCategory || existing" class="row">
        <select id="new-product-category" v-model="category" :disabled="!!existing">
          <option value="">{{ t('common.noCategory') }}</option>
          <option v-for="c in sortedCategories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <button
          v-if="!existing"
          type="button"
          class="secondary row__btn"
          :title="t('np.newCategory')"
          :aria-label="t('np.newCategory')"
          @click="startNewCategory"
        >
          <AppIcon name="add" :size="20" />
        </button>
      </div>
      <div v-else class="row">
        <input
          id="new-product-category"
          ref="categoryInput"
          :value="categoryName"
          :placeholder="t('np.newCategoryPlaceholder')"
          autocomplete="off"
          @input="categoryName = $event.target.value"
        />
        <button
          type="button"
          class="secondary row__btn"
          :title="t('np.chooseCategory')"
          :aria-label="t('np.chooseCategory')"
          @click="cancelNewCategory"
        >
          <AppIcon name="close" :size="20" />
        </button>
      </div>
      <p v-if="newCategory && !existing && sameCategory" class="note">{{ t('np.categoryExists', { name: sameCategory.name }) }}</p>
      <p v-else-if="newCategory && !existing && categoryName.trim()" class="note">{{ t('np.categoryWillAdd', { name: categoryName.trim() }) }}</p>

      <p v-if="!name.trim()" class="note error">{{ t('np.empty') }}</p>
      <p v-else-if="newCategory && !existing && !categoryName.trim()" class="note error">{{ t('np.categoryEmpty') }}</p>
      <p v-else-if="existing && !toList" class="note error">{{ t('prod.exists', { name: existing.name }) }}</p>
      <p v-else-if="existing" class="note">
        {{ t('np.exists', { name: existing.name, category: existingCategory }) }}
      </p>
      <p v-else class="note">{{ t(toList ? 'np.willAdd' : 'np.willAddProduct') }}</p>

      <div class="dialog__actions">
        <button
          type="submit"
          class="dialog__btn"
          :disabled="blocked"
          :title="t(toList ? 'np.addToList' : 'common.add')"
          :aria-label="t(toList ? 'np.addToList' : 'common.add')"
        >
          <AppIcon name="check" :size="22" />
        </button>
        <button type="button" class="secondary dialog__btn" :title="t('common.cancel')" :aria-label="t('common.cancel')" @click="emit('cancel')">
          <AppIcon name="close" :size="22" />
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
label {
  display: block;
  margin: 0.5rem 0 0.25rem;
  font-weight: 600;
  font-size: 0.9rem;
}
input,
select {
  width: 100%;
}
.row {
  display: flex;
  gap: 0.5rem;
  align-items: stretch;
}
.row select,
.row input {
  flex: 1;
  min-width: 0;
}
.row__btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 0.7rem;
}
.note {
  margin: 0.75rem 0 0;
  font-size: 0.85rem;
  color: var(--muted);
}
.note.error {
  color: var(--danger);
}
</style>
