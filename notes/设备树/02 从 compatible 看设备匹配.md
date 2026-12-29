---
demo: true
date: 2026-12-16
summary: 如何阅读从具体型号到兼容型号排列的字符串列表。
---

## 一组有顺序的名字

在设备树里，`compatible` 可以是一组字符串，通常从最具体的型号排到更通用的兼容型号。下面的虚构示例表示，新器件也支持旧型号约定的接口。

```text
compatible = "example,sensor-v2", "example,sensor-v1";
```

## 阅读驱动时如何使用

先查设备树绑定文档，确认型号与属性约束，再看驱动的匹配表是否包含对应字符串。有些驱动还会根据匹配到的型号选用不同的寄存器表。

## 匹配之后

能找到对应的字符串只是排查中的一步。还需要确认父总线已注册，设备节点已启用，驱动初始化所需的时钟、电源等资源也已准备好。

参阅 [Linux 内核文档 · Devicetree Usage Model](https://docs.kernel.org/devicetree/usage-model.html)。
