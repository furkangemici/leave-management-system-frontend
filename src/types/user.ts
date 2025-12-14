export type UserResponse = {
  id: number
  email: string
  firstName: string
  lastName: string
  phoneNumber?: string | null
  address?: string | null
  departmentName?: string | null
  roleName?: string | null
  roles?: string[]
  role?: string // Geriye dönük uyumluluk veya hatalı isimlendirme için
}

export type UpdateProfileRequest = {
  phoneNumber?: string
  address?: string
}
