# API 接口文档

Base URL: `http://localhost:3000`

所有业务 API 均需身份认证，请求头需携带 NextAuth 自动设置的 Cookie（浏览器访问时自动处理）。
使用 Postman 测试时，先用 `/api/auth/csrf` 和 `/api/auth/callback/credentials` 登录获取 session。

---

## 1. 动作管理 `/api/movements`

### GET /api/movements
获取动作列表（系统预设 + 用户自定义）。

**Query 参数（可选）：**
| 参数 | 类型 | 说明 |
|------|------|------|
| category | string | 过滤：`time` / `count` |
| area | string | 过滤：`chest` / `shoulder` / `back` / `abdomen` / `arm` / `leg` / `body` |

**响应 200：**
```json
{
  "movements": [
    {
      "id": "uuid",
      "name": "俯卧撑",
      "category": "count",
      "area": "chest",
      "userId": null,
      "createdAt": "2026-06-02T00:00:00.000Z",
      "updatedAt": "2026-06-02T00:00:00.000Z",
      "deletedAt": null
    }
  ]
}
```

### POST /api/movements
创建自定义动作。

**Body：**
```json
{
  "name": "引体向上",
  "category": "count",
  "area": "back"
}
```

**响应 201：** 返回创建的 `movement` 对象。

### PUT /api/movements
编辑动作（仅能编辑自己创建的动作）。

**Body：**
```json
{
  "id": "uuid",
  "name": "新名称"
}
```
可选字段：`name`、`category`、`area`，传哪些改哪些。

**响应 200：** 返回更新后的 `movement` 对象。

**响应 404：** 动作不存在或无权编辑。

### DELETE /api/movements
软删除动作（仅能删除自己创建的动作）。

**Body：**
```json
{
  "id": "uuid"
}
```

**响应 200：**
```json
{ "message": "删除成功" }
```

---

## 2. 训练计划管理 `/api/fitnesses`

### GET /api/fitnesses
获取当前用户的训练计划列表（含动作和组信息）。

**响应 200：**
```json
{
  "fitnesses": [
    {
      "id": "uuid",
      "userId": "uuid",
      "name": "胸肌训练日",
      "createdAt": "...",
      "updatedAt": "...",
      "deletedAt": null,
      "fitnessMovements": [
        {
          "id": "uuid",
          "fitnessId": "uuid",
          "movementId": "uuid",
          "sortOrder": 0,
          "movement": { "id": "uuid", "name": "卧推", ... },
          "sets": [
            {
              "id": "uuid",
              "fitnessMovementId": "uuid",
              "setNumber": 1,
              "reps": 10,
              "durationSeconds": 0,
              "weightKg": 60,
              "restSeconds": 90
            }
          ]
        }
      ]
    }
  ]
}
```

### POST /api/fitnesses
创建训练计划（事务写入 fitness + fitness_movement + fitness_set 三张表）。

**Body：**
```json
{
  "name": "胸肌训练日",
  "movements": [
    {
      "movementId": "动作1的uuid",
      "sortOrder": 0,
      "sets": [
        { "setNumber": 1, "reps": 10, "durationSeconds": 0, "weightKg": 60, "restSeconds": 90 },
        { "setNumber": 2, "reps": 8, "durationSeconds": 0, "weightKg": 65, "restSeconds": 90 }
      ]
    },
    {
      "movementId": "动作2的uuid",
      "sortOrder": 1,
      "sets": [
        { "setNumber": 1, "reps": 12, "durationSeconds": 0, "weightKg": 40, "restSeconds": 60 }
      ]
    }
  ]
}
```

**响应 201：** 返回完整创建的计划对象（含 movements 和 sets）。

### PUT /api/fitnesses
编辑训练计划（事务：先删旧关联再重新写入）。

**Body：**
```json
{
  "id": "计划的uuid",
  "name": "更新后的名称",
  "movements": [ /* 同创建格式 */ ]
}
```
`name` 和 `movements` 均为可选，传哪个改哪个。

**响应 200：** 返回更新后的计划对象。

### DELETE /api/fitnesses
软删除训练计划。

**Body：**
```json
{ "id": "uuid" }
```

**响应 200：** `{ "message": "删除成功" }`

### PATCH /api/fitnesses
批量更新训练计划排序。

**Body：**
```json
{
  "orders": [
    { "id": "uuid-1", "sortOrder": 0 },
    { "id": "uuid-2", "sortOrder": 1 },
    { "id": "uuid-3", "sortOrder": 2 }
  ]
}
```

**说明：** 拖拽排序后，将全部计划的 ID 和新序号一次性提交。后端会验证所有计划属于当前用户。

**响应 200：** `{ "message": "排序更新成功" }`

---

## 3. 训练记录 `/api/records`

### POST /api/records
创建训练记录（事务写入 record + record_movement + record_set 三张表）。

**Body：**
```json
{
  "name": "今日训练",
  "startedAt": "2026-06-02T10:00:00.000Z",
  "finishedAt": "2026-06-02T11:00:00.000Z",
  "note": "今天状态不错",
  "movements": [
    {
      "movementId": "动作uuid",
      "sortOrder": 0,
      "sets": [
        { "setNumber": 1, "reps": 10, "durationSeconds": 0, "weightKg": 60, "restSeconds": 90, "isCompleted": true },
        { "setNumber": 2, "reps": 8, "durationSeconds": 0, "weightKg": 65, "restSeconds": 90, "isCompleted": true }
      ]
    }
  ]
}
```

**字段说明：**
| 字段 | 必填 | 说明 |
|------|------|------|
| name | 是 | 本次训练名称 |
| startedAt | 是 | ISO 8601 格式开始时间 |
| finishedAt | 否 | 结束时间 |
| note | 否 | 训练笔记 |
| movements | 是 | 动作数组，最少 1 个 |
| movements[].movementId | 是 | 动作 ID |
| movements[].sets | 是 | 组数组，最少 1 组 |
| sets[].isCompleted | 否 | 默认 false |

**响应 201：** 返回完整创建记录对象。

---

## 4. 当周训练情况 `/api/records/weekly`

### GET /api/records/weekly
获取当周哪些天有训练记录（仅返回日期列表，不含具体内容）。

**响应 200：**
```json
{
  "dates": ["2026-06-01", "2026-06-03"]
}
```

---

## 5. 月训练记录 `/api/records/monthly`

### GET /api/records/monthly?year=2026&month=6
获取指定月的训练记录（含动作和组的完整内容）。

**Query 参数（可选，默认当前月）：**
| 参数 | 类型 | 说明 |
|------|------|------|
| year | number | 年份 |
| month | number | 月份（1-12） |

**响应 200：**
```json
{
  "records": [
    {
      "id": "uuid",
      "userId": "uuid",
      "name": "今日训练",
      "startedAt": "...",
      "finishedAt": "...",
      "note": "今天状态不错",
      "isCompleted": false,
      "createdAt": "...",
      "deletedAt": null,
      "recordMovements": [
        {
          "id": "uuid",
          "movementId": "uuid",
          "sortOrder": 0,
          "movement": { "id": "uuid", "name": "卧推", ... },
          "sets": [
            {
              "id": "uuid",
              "setNumber": 1,
              "reps": 10,
              "durationSeconds": 0,
              "weightKg": 60,
              "restSeconds": 90,
              "isCompleted": true
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 常见错误响应

| HTTP 状态码 | 说明 |
|-------------|------|
| 400 | 请求参数校验失败（body 格式错误、缺少必填字段） |
| 401 | 未登录 |
| 404 | 资源不存在或无权操作 |
| 405 | 请求方法不支持 |
| 500 | 服务器内部错误 |

校验失败时返回格式示例：
```json
{
  "message": "请求参数校验失败",
  "errors": {
    "name": ["动作名称为必填项"],
    "category": ["Invalid enum value"]
  }
}
```
