# 模拟客服问题

以下样本同时用于测试夹具，源文件位于 tests/fixtures/mock_customer_questions.json。

1. case_001  
   问题：快递单号 SF123456789 到哪里了  
   期望分类：logistics_query  
   关键字段：logistics_no 为 SF123456789

2. case_002  
   问题：订单 A10001 已经三天了，物流为什么还没更新  
   期望分类：logistics_query  
   关键字段：order_no 为 A10001

3. case_003  
   问题：手机号 13800138000 的包裹配送到哪了  
   期望分类：logistics_query  
   关键字段：phone 为 13800138000

4. case_004  
   问题：订单 A10002 的蓝牙耳机有质量问题，我要退款  
   期望分类：refund_request  
   关键字段：order_no 为 A10002，product_name 为 蓝牙耳机，refund_reason 为 质量问题

5. case_005  
   问题：订单 A10003 不想要了，麻烦帮我退货退款  
   期望分类：refund_request  
   关键字段：order_no 为 A10003，refund_reason 为 不想要了

6. case_006  
   问题：我没收到货，想退款  
   期望分类：refund_request  
   关键字段：refund_reason 为 未收到商品

7. case_007  
   问题：我想开发票，订单 A10007，发票抬头是北京星河科技有限公司，税号 91110108MA01ABCDEF  
   期望分类：invoice_request  
   关键字段：order_no 为 A10007，invoice_title 为 北京星河科技有限公司，tax_no 为 91110108MA01ABCDEF

8. case_008  
   问题：订单 A10008 的电子发票没有收到  
   期望分类：invoice_request  
   关键字段：order_no 为 A10008

9. case_009  
   问题：客服一直不处理，我要投诉  
   期望分类：complaint  
   关键字段：无

10. case_010  
   问题：订单 A10010 丢件了，必须投诉升级处理  
   期望分类：complaint  
   关键字段：order_no 为 A10010

11. case_011  
   问题：账号 user_777 被限制下单了，请帮我恢复  
   期望分类：account_issue  
   关键字段：user_id 为 user_777

12. case_012  
   问题：手机号 13900139000 登录不了账户  
   期望分类：account_issue  
   关键字段：phone 为 13900139000

13. case_013  
   问题：这款蓝牙耳机支持苹果手机吗  
   期望分类：product_consultation  
   关键字段：product_name 为 蓝牙耳机

14. case_014  
   问题：运动鞋有没有 42 码，适合跑步吗  
   期望分类：product_consultation  
   关键字段：product_name 为 运动鞋

15. case_015  
   问题：订单 A10015 支付成功了吗  
   期望分类：order_query  
   关键字段：order_no 为 A10015

16. case_016  
   问题：我购买的咖啡机订单 A10016 什么时候发货  
   期望分类：order_query  
   关键字段：order_no 为 A10016，product_name 为 咖啡机

17. case_017  
   问题：手机壳破损了，订单 A10017，想换货  
   期望分类：refund_request  
   关键字段：order_no 为 A10017，product_name 为 手机壳，refund_reason 为 商品破损

18. case_018  
   问题：快递单号 JD987654321 显示签收，但我没有拿到  
   期望分类：logistics_query  
   关键字段：logistics_no 为 JD987654321

19. case_019  
   问题：我买的东西不满意，帮我处理一下  
   期望分类：other  
   关键字段：无

20. case_020  
   问题：我要开公司发票，但是忘了订单号  
   期望分类：invoice_request  
   关键字段：无
