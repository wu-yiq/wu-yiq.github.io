---
demo: true
date: 2026-12-26
summary: 从父节点的地址和长度单元，读懂不同总线下的 reg 属性。
---

## 先看父节点

解析子节点的 `reg` 时，先看父节点的 `#address-cells` 和 `#size-cells`。它们规定每组地址与长度分别占用多少个 32 位单元。

## 同样的地址，不同的表示

当父节点设置地址占一个单元、长度占零个单元时，可以看到这样的设备地址。

```text
reg = <0x30>;
```

如果父节点规定地址和长度各占一个单元，下面的一组值分别表示起始地址和长度。

```text
reg = <0x1000 0x100>;
```

## 阅读顺序

先定位子节点挂在哪条总线上，再按父节点的约定给数值分组。总线地址如何转换为处理器可见的地址，还需要看上游的地址映射。

参阅 [Devicetree Specification · 基本属性](https://devicetree-specification.readthedocs.io/en/stable/devicetree-basics.html)。
