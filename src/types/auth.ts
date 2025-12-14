export type AuthResponse = {
  token: string
  tokenType: string
  userId: number
  userEmail: string
  roles: string[]
  departmentName?: string
}
