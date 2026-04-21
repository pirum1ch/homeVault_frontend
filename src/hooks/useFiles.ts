import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteFile, getFiles, uploadFile } from '../api/files'
import toast from 'react-hot-toast'

export function useFiles(page: number, size: number) {
  return useQuery({
    queryKey: ['files', page, size],
    queryFn: () => getFiles(page, size),
    refetchInterval: 15000,
  })
}

export function useUploadFile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: (p: number) => void }) =>
      uploadFile(file, onProgress),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['files'] })
      toast.success('Файл принят в обработку')
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number } }).response?.status
      if (status === 507) toast.error('Недостаточно места на буферном диске')
      else toast.error('Ошибка загрузки файла')
    },
  })
}

export function useDeleteFile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteFile(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['files'] })
      toast.success('Файл удалён')
    },
    onError: () => toast.error('Ошибка удаления файла'),
  })
}
