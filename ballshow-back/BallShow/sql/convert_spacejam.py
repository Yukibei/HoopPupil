#!/usr/bin/env python3
"""
SpaceJam 数据转换为入库格式脚本

功能：
1. 读取 extract_keypoints.py 输出的 JSON 文件
2. 按动作分组
3. 生成 bball_nba_star.pose_templates 可用的格式
4. 输出 SQL INSERT 语句
"""

import os
import json
import argparse
from pathlib import Path
from typing import Dict, List, Any
from collections import defaultdict


def convert_to_templates(keypoints_dir: Path, limit_per_action: int = 100) -> Dict[str, Any]:
    """将关键点数据转换为模板格式"""
    
    # 读取所有 JSON 文件
    json_files = list(keypoints_dir.glob("*.json"))
    if not json_files:
        print(f"警告: 没有找到 JSON 文件: {keypoints_dir}")
        return {}
    
    # 过滤掉 summary.json
    json_files = [f for f in json_files if f.name != "summary.json"]
    
    print(f"读取 {len(json_files)} 个关键点文件...")
    
    # 按动作分组
    action_groups = defaultdict(list)
    for json_file in json_files:
        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            clip_id = data.get("clip_id", "")
            action = data.get("action", "")
            keypoints = data.get("keypoints", [])
            
            if action and keypoints:
                action_groups[action].append({
                    "clip_id": clip_id,
                    "keypoints": keypoints
                })
        except Exception as e:
            print(f"  读取失败 {json_file.name}: {e}")
    
    # 限制每个动作的数量
    templates = {}
    for action, items in action_groups.items():
        if limit_per_action > 0 and len(items) > limit_per_action:
            items = items[:limit_per_action]
        
        templates[action] = items
    
    return templates


def generate_star_templates(templates: Dict[str, Any], star_name: str = "spacejam") -> List[Dict]:
    """生成球星模板数据（模拟一个球星有多个动作）"""
    
    # 这里简化处理：创建一个"虚拟球星"
    # 实际使用时，可以按 clip_id 前缀或其他方式分配到不同球星
    
    star_templates = []
    
    for action, items in templates.items():
        for item in items:
            star_templates.append({
                "action": action,
                "keypoints": item["keypoints"],
                "source": f"spacejam_{item['clip_id']}"
            })
    
    return star_templates


def generate_sql_insert(star_id: int, star_name: str, templates: List[Dict], output_file: Path):
    """生成 SQL INSERT 语句"""
    
    import json
    
    # 转换为 JSON 字符串
    templates_json = json.dumps(templates, ensure_ascii=False, indent=2)
    
    # 转义单引号
    templates_json = templates_json.replace("'", "''")
    
    sql = f"""-- SpaceJam 动作模板数据
-- star_id: {star_id}
-- star_name: {star_name}
-- 动作模板数量: {len(templates)}

INSERT INTO bball_nba_star (star_id, star_name, pose_templates)
VALUES ({star_id}, '{star_name}', '{templates_json}')
ON DUPLICATE KEY UPDATE pose_templates = VALUES(pose_templates);
"""
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(sql)
    
    print(f"SQL 已保存到: {output_file}")
    return sql


def main():
    parser = argparse.ArgumentParser(description="SpaceJam 数据转换为入库格式")
    parser.add_argument("--input", "-i", required=True, help="extract_keypoints.py 输出的目录")
    parser.add_argument("--output", "-o", help="SQL 输出文件（默认: ./spacejam_templates.sql）")
    parser.add_argument("--star-id", "-s", type=int, default=9999, help="球星 ID（默认: 9999）")
    parser.add_argument("--star-name", "-n", default="spacejam", help="球星名称（默认: spacejam）")
    parser.add_argument("--limit", "-l", type=int, default=100, help="每个动作限制数量（默认: 100）")
    
    args = parser.parse_args()
    
    input_dir = Path(args.input)
    output_file = Path(args.output) if args.output else input_dir / "spacejam_templates.sql"
    
    # 转换
    print(f"读取目录: {input_dir}")
    templates_dict = convert_to_templates(input_dir, args.limit)
    
    # 统计
    print("\n动作统计:")
    total = 0
    for action, items in sorted(templates_dict.items()):
        print(f"  {action}: {len(items)}")
        total += len(items)
    print(f"  总计: {total}")
    
    # 生成球星模板
    print("\n生成球星模板...")
    star_templates = generate_star_templates(templates_dict, args.star_name)
    print(f"生成 {len(star_templates)} 个模板")
    
    # 生成 SQL
    print(f"\n生成 SQL...")
    sql = generate_sql_insert(args.star_id, args.star_name, star_templates, output_file)
    
    # 打印前 50 行
    print("\nSQL 预览（前 50 行）:")
    for i, line in enumerate(sql.split('\n')[:50]):
        print(line)
    
    if len(sql.split('\n')) > 50:
        print(f"...（共 {len(sql.split(chr(10)))} 行）")


if __name__ == "__main__":
    main()
