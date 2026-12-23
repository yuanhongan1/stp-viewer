# STP Viewer V1.1 - 测试记录

## 测试文件
- 文件名：新水壶装配.stp
- 文件大小：3,396,689 bytes（约 3.24 MiB）
- STEP 标准：AP214 / AUTOMOTIVE_DESIGN

## 几何结构检查
使用 CadQuery 所调用的 OpenCascade 几何内核独立导入，导入成功。

| 项目 | 检查结果 |
|---|---:|
| PRODUCT 产品定义 | 13 |
| NEXT_ASSEMBLY_USAGE_OCCURRENCE 装配引用 | 12 |
| MANIFOLD_SOLID_BREP 实体记录 | 9 |
| CLOSED_SHELL 闭合壳 | 9 |
| ADVANCED_FACE 曲面 | 636 |
| 实际导入实体数 | 9 |
| 总包围盒 X | 131.637 mm |
| 总包围盒 Y | 135.095 mm |
| 总包围盒 Z | 185.420 mm |

## 结论
该 STP 文件本身可被 OpenCascade 正常读取，几何数据完整性初步通过。桌面端独立导入耗时约 1.5 秒（仅供参考，不代表 iPhone 性能）。

## 尚未完成的验证
1. 尚未在 iPhone Safari / PWA 中实际加载该文件。
2. 尚未验证 iPhone 上的旋转、缩放、平移流畅度。
3. 尚未验证不同 iPhone 型号的内存表现。
4. 目前 STEP 解析器及 Three.js 从 CDN 加载，首次打开需要网络。

因此当前版本是可继续部署测试的原型，不应视为已经完成 iPhone 实机验收。
